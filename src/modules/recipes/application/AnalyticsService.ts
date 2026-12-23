import { Inject, Injectable } from '@nestjs/common';
import {
  type AnalyticsRange,
  type DashboardAnalyticsResult,
  type IAnalyticsService,
} from '../ports/in/analytics/IAnalyticsService.js';
import {
  ANALYTICS_REPOSITORY_PORT,
  type IAnalyticsRepository,
} from '../ports/out/analytics/IAnalyticsRepository.js';

@Injectable()
export class AnalyticsService implements IAnalyticsService {
  constructor(
    @Inject(ANALYTICS_REPOSITORY_PORT)
    private readonly analyticsRepository: IAnalyticsRepository,
  ) {}

  async getDashboard(range: AnalyticsRange = '7d'): Promise<DashboardAnalyticsResult> {
    const normalizedRange: AnalyticsRange =
      range === '7d' || range === '30d' || range === 'all' ? range : '7d';
    return await this.analyticsRepository.getDashboardMetrics(normalizedRange);
  }
}
