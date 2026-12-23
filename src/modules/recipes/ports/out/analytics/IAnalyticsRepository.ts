import {
  type AnalyticsRange,
  type DashboardAnalyticsResult,
} from '../../in/analytics/IAnalyticsService.js';

export const ANALYTICS_REPOSITORY_PORT = Symbol('ANALYTICS_REPOSITORY_PORT');

export interface IAnalyticsRepository {
  getDashboardMetrics(range: AnalyticsRange): Promise<DashboardAnalyticsResult>;
}
