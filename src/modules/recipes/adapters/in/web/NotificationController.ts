import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  NOTIFICATION_SERVICE_PORT,
  type INotificationService,
} from '../../../ports/in/notification/INotificationService.js';
import { NotificationNotFoundException } from '../../../domain/exceptions/notification/NotificationNotFoundException.js';
import { NotificationAccessDeniedException } from '../../../domain/exceptions/notification/NotificationAccessDeniedException.js';
import { InvalidNotificationDataException } from '../../../domain/exceptions/notification/InvalidNotificationDataException.js';
import { UserNotFoundException } from '../../../domain/exceptions/user/UserNotFoundException.js';
import { SendNotificationDto } from './dto/notification/SendNotificationDto.js';
import { BroadcastNotificationDto } from './dto/notification/BroadcastNotificationDto.js';
import { NotificationResponseDto } from './dto/notification/NotificationResponseDto.js';
import { UnreadCountResponseDto } from './dto/notification/UnreadCountResponseDto.js';
import { MarkAllReadResponseDto } from './dto/notification/MarkAllReadResponseDto.js';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationController {
  constructor(
    @Inject(NOTIFICATION_SERVICE_PORT)
    private readonly notificationService: INotificationService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Gửi thông báo tới một người dùng cụ thể' })
  @ApiResponse({ status: HttpStatus.CREATED, type: NotificationResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu thông báo không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy người dùng.' })
  async send(@Body() dto: SendNotificationDto): Promise<NotificationResponseDto> {
    try {
      const sent = await this.notificationService.send(dto);
      return NotificationResponseDto.fromDomain(sent);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Post('broadcast')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Gửi thông báo hàng loạt tới tất cả người dùng đang hoạt động (Admin)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: [NotificationResponseDto] })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu thông báo không hợp lệ.' })
  async broadcast(@Body() dto: BroadcastNotificationDto): Promise<NotificationResponseDto[]> {
    try {
      const notifications = await this.notificationService.broadcastToActiveUsers(dto);
      return notifications.map((item) => NotificationResponseDto.fromDomain(item));
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Lấy danh sách thông báo của người dùng' })
  @ApiParam({ name: 'userId', type: String })
  @ApiQuery({ name: 'onlyUnread', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: [NotificationResponseDto] })
  async findByUser(
    @Param('userId') userId: string,
    @Query('onlyUnread') onlyUnread?: string,
  ): Promise<NotificationResponseDto[]> {
    const notifications = await this.notificationService.getByUserId(
      userId,
      onlyUnread === 'true',
    );
    return notifications.map((item) => NotificationResponseDto.fromDomain(item));
  }

  @Get('user/:userId/unread-count')
  @ApiOperation({ summary: 'Đếm số lượng thông báo chưa đọc của người dùng' })
  @ApiParam({ name: 'userId', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: UnreadCountResponseDto })
  async countUnread(@Param('userId') userId: string): Promise<UnreadCountResponseDto> {
    const unreadCount = await this.notificationService.countUnread(userId);
    return { userId, unreadCount };
  }

  @Patch('user/:userId/read-all')
  @ApiOperation({ summary: 'Đánh dấu tất cả thông báo của người dùng là đã đọc' })
  @ApiParam({ name: 'userId', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: MarkAllReadResponseDto })
  async markAllAsRead(@Param('userId') userId: string): Promise<MarkAllReadResponseDto> {
    const markedCount = await this.notificationService.markAllAsRead(userId);
    return { userId, markedCount };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết một thông báo theo ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: NotificationResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy thông báo.' })
  async findOne(@Param('id') id: string): Promise<NotificationResponseDto> {
    try {
      const notification = await this.notificationService.getById(id);
      return NotificationResponseDto.fromDomain(notification);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Đánh dấu một thông báo là đã đọc' })
  @ApiParam({ name: 'id', type: String })
  @ApiQuery({ name: 'userId', required: true, type: String })
  @ApiResponse({ status: HttpStatus.OK, type: NotificationResponseDto })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không phải chủ sở hữu thông báo.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy thông báo.' })
  async markAsRead(
    @Param('id') id: string,
    @Query('userId') userId: string,
  ): Promise<NotificationResponseDto> {
    if (!userId) {
      throw new BadRequestException('userId query parameter is required');
    }
    try {
      const updated = await this.notificationService.markAsRead(id, userId);
      return NotificationResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/unread')
  @ApiOperation({ summary: 'Đánh dấu một thông báo là chưa đọc' })
  @ApiParam({ name: 'id', type: String })
  @ApiQuery({ name: 'userId', required: true, type: String })
  @ApiResponse({ status: HttpStatus.OK, type: NotificationResponseDto })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không phải chủ sở hữu thông báo.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy thông báo.' })
  async markAsUnread(
    @Param('id') id: string,
    @Query('userId') userId: string,
  ): Promise<NotificationResponseDto> {
    if (!userId) {
      throw new BadRequestException('userId query parameter is required');
    }
    try {
      const updated = await this.notificationService.markAsUnread(id, userId);
      return NotificationResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa một thông báo' })
  @ApiParam({ name: 'id', type: String })
  @ApiQuery({ name: 'userId', required: true, type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã xóa thông báo.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không phải chủ sở hữu thông báo.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy thông báo.' })
  async delete(@Param('id') id: string, @Query('userId') userId: string): Promise<void> {
    if (!userId) {
      throw new BadRequestException('userId query parameter is required');
    }
    try {
      await this.notificationService.delete(id, userId);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private handleDomainError(error: unknown): never {
    if (
      error instanceof NotificationNotFoundException ||
      error instanceof UserNotFoundException
    ) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof NotificationAccessDeniedException) {
      throw new ForbiddenException(error.message);
    }
    if (error instanceof InvalidNotificationDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
