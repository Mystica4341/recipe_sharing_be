import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import {
  type AiDailyUsagePoint,
  type AnalyticsRange,
  type DashboardAnalyticsResult,
  type TopBookmarkedRecipeMetric,
} from '../../../ports/in/analytics/IAnalyticsService.js';
import { IAnalyticsRepository } from '../../../ports/out/analytics/IAnalyticsRepository.js';

@Injectable()
export class AnalyticsRepository implements IAnalyticsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardMetrics(range: AnalyticsRange): Promise<DashboardAnalyticsResult> {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let rangeStart: Date | undefined;
    if (range === '7d') {
      rangeStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === '30d') {
      rangeStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const seriesDays = range === '7d' ? 7 : 14;
    const seriesStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - (seriesDays - 1),
    );

    const [
      topViewedRecords,
      groupedBookmarks,
      todayAgg,
      monthAgg,
      rangeAgg,
      seriesLogs,
    ] = await Promise.all([
      this.prisma.recipe.findMany({
        where: { status: 'PUBLISHED', deletedAt: null },
        orderBy: { viewCount: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          slug: true,
          thumbnailUrl: true,
          difficulty: true,
          cookingTimeMinutes: true,
          viewCount: true,
        },
      }),
      this.prisma.bookmark.groupBy({
        by: ['recipeId'],
        where: {
          ...(rangeStart ? { createdAt: { gte: rangeStart } } : {}),
          recipe: { status: 'PUBLISHED', deletedAt: null },
        },
        _count: { recipeId: true },
        orderBy: { _count: { recipeId: 'desc' } },
        take: 5,
      }),
      this.prisma.aiTokenLog.aggregate({
        where: { createdAt: { gte: startOfToday } },
        _count: { id: true },
        _sum: { totalTokens: true },
      }),
      this.prisma.aiTokenLog.aggregate({
        where: { createdAt: { gte: startOfMonth } },
        _count: { id: true },
        _sum: { totalTokens: true },
      }),
      this.prisma.aiTokenLog.aggregate({
        where: rangeStart ? { createdAt: { gte: rangeStart } } : undefined,
        _count: { id: true },
        _sum: { totalTokens: true },
      }),
      this.prisma.aiTokenLog.findMany({
        where: { createdAt: { gte: seriesStart } },
        select: { createdAt: true, totalTokens: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    let topBookmarked: TopBookmarkedRecipeMetric[] = [];
    if (groupedBookmarks.length > 0) {
      const recipeIds = groupedBookmarks.map((g) => g.recipeId);
      const bookmarkedRecipes = await this.prisma.recipe.findMany({
        where: { id: { in: recipeIds } },
        select: {
          id: true,
          title: true,
          slug: true,
          thumbnailUrl: true,
          difficulty: true,
          cookingTimeMinutes: true,
        },
      });
      const mapById = new Map(bookmarkedRecipes.map((r) => [r.id, r]));
      topBookmarked = groupedBookmarks
        .map((g): TopBookmarkedRecipeMetric | null => {
          const rec = mapById.get(g.recipeId);
          if (!rec) return null;
          return {
            recipeId: rec.id,
            title: rec.title,
            slug: rec.slug,
            thumbnailUrl: rec.thumbnailUrl,
            difficulty: String(rec.difficulty),
            cookingTimeMinutes: rec.cookingTimeMinutes,
            bookmarkCount: g._count.recipeId,
          };
        })
        .filter((item): item is TopBookmarkedRecipeMetric => item !== null);
    }

    // Build continuous daily series buckets
    const buckets = new Map<string, { calls: number; tokens: number }>();
    for (let i = 0; i < seriesDays; i++) {
      const d = new Date(seriesStart.getFullYear(), seriesStart.getMonth(), seriesStart.getDate() + i);
      buckets.set(this.formatDateKey(d), { calls: 0, tokens: 0 });
    }
    for (const log of seriesLogs) {
      const key = this.formatDateKey(log.createdAt);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.calls += 1;
        bucket.tokens += log.totalTokens;
      }
    }

    const dailySeries: AiDailyUsagePoint[] = Array.from(buckets.entries()).map(([date, val]) => ({
      date,
      calls: val.calls,
      tokens: val.tokens,
    }));

    return {
      range,
      topViewed: topViewedRecords.map((r) => ({
        recipeId: r.id,
        title: r.title,
        slug: r.slug,
        thumbnailUrl: r.thumbnailUrl,
        difficulty: r.difficulty,
        cookingTimeMinutes: r.cookingTimeMinutes,
        viewCount: r.viewCount,
      })),
      topBookmarked,
      aiUsage: {
        todayCalls: todayAgg._count.id,
        todayTokens: todayAgg._sum.totalTokens ?? 0,
        monthCalls: monthAgg._count.id,
        monthTokens: monthAgg._sum.totalTokens ?? 0,
        rangeCalls: rangeAgg._count.id,
        rangeTokens: rangeAgg._sum.totalTokens ?? 0,
        dailySeries,
      },
    };
  }

  private formatDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
