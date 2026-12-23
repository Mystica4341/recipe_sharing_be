import { Controller, Get, HttpStatus, Inject, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { JwtAuthGuard } from '../../../../../shared/auth/JwtAuthGuard.js';
import { RolesGuard } from '../../../../../shared/auth/RolesGuard.js';
import { Roles } from '../../../../../shared/auth/RolesDecorator.js';
import {
  ANALYTICS_SERVICE_PORT,
  type AnalyticsRange,
  type DashboardAnalyticsResult,
  type IAnalyticsService,
} from '../../../ports/in/analytics/IAnalyticsService.js';

@ApiTags('analytics')
@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.CHEF)
@ApiBearerAuth('access-token')
export class AnalyticsController {
  constructor(
    @Inject(ANALYTICS_SERVICE_PORT)
    private readonly analyticsService: IAnalyticsService,
  ) {}

  @Get('dashboard')
  @ApiOperation({
    summary: 'Thống kê Dashboard (Top 5 xem nhiều, Top 5 lưu nhiều, AI Token) (Admin / Chef)',
  })
  @ApiQuery({
    name: 'range',
    required: false,
    enum: ['7d', '30d', 'all'],
    description: 'Khoảng thời gian lọc (7d, 30d, all)',
  })
  @ApiResponse({ status: HttpStatus.OK })
  async getDashboard(@Query('range') range?: AnalyticsRange): Promise<DashboardAnalyticsResult> {
    return await this.analyticsService.getDashboard(range);
  }
}
