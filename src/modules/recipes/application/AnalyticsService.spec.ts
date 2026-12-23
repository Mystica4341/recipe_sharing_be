import { describe, expect, it, vi } from 'vitest';
import { type AnalyticsRange } from '../ports/in/analytics/IAnalyticsService.js';
import { type IAnalyticsRepository } from '../ports/out/analytics/IAnalyticsRepository.js';
import { AnalyticsService } from './AnalyticsService.js';

describe('AnalyticsService', () => {
  it('delegates valid range to repository and defaults invalid range to 7d', async () => {
    const getDashboardMetrics = vi.fn(async (range: AnalyticsRange) => ({
      range,
      topViewed: [],
      topBookmarked: [],
      aiUsage: {
        todayCalls: 0,
        todayTokens: 0,
        monthCalls: 1,
        monthTokens: 500,
        rangeCalls: 1,
        rangeTokens: 500,
        dailySeries: [],
      },
    }));
    const repo: IAnalyticsRepository = { getDashboardMetrics };
    const service = new AnalyticsService(repo);

    const res30 = await service.getDashboard('30d');
    expect(res30.range).toBe('30d');
    expect(getDashboardMetrics).toHaveBeenCalledWith('30d');

    const resFallback = await service.getDashboard('invalid' as AnalyticsRange);
    expect(resFallback.range).toBe('7d');
  });
});
