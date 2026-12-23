export type AnalyticsRange = '7d' | '30d' | 'all';

export interface TopBookmarkedRecipeMetric {
  recipeId: string;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
  difficulty: string;
  cookingTimeMinutes: number;
  bookmarkCount: number;
}

export interface TopViewedRecipeMetric {
  recipeId: string;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
  difficulty: string;
  cookingTimeMinutes: number;
  viewCount: number;
}

export interface AiDailyUsagePoint {
  date: string;
  calls: number;
  tokens: number;
}

export interface AiUsageAnalytics {
  todayCalls: number;
  todayTokens: number;
  monthCalls: number;
  monthTokens: number;
  rangeCalls: number;
  rangeTokens: number;
  dailySeries: AiDailyUsagePoint[];
}

export interface DashboardAnalyticsResult {
  range: AnalyticsRange;
  topViewed: TopViewedRecipeMetric[];
  topBookmarked: TopBookmarkedRecipeMetric[];
  aiUsage: AiUsageAnalytics;
}

export const ANALYTICS_SERVICE_PORT = Symbol('ANALYTICS_SERVICE_PORT');

export interface IAnalyticsService {
  getDashboard(range?: AnalyticsRange): Promise<DashboardAnalyticsResult>;
}
