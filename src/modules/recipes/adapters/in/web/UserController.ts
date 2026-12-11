import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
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
  USER_SERVICE_PORT,
  type IUserService,
} from '../../../ports/in/user/IUserService.js';
import { UserNotFoundException } from '../../../domain/exceptions/user/UserNotFoundException.js';
import { UserAlreadyExistsException } from '../../../domain/exceptions/user/UserAlreadyExistsException.js';
import { InvalidUserDataException } from '../../../domain/exceptions/user/InvalidUserDataException.js';
import { CreateUserDto } from './dto/user/CreateUserDto.js';
import { UpdateUserProfileDto } from './dto/user/UpdateUserProfileDto.js';
import { UpdateUserAvatarDto } from './dto/user/UpdateUserAvatarDto.js';
import { ChangeUserRoleDto } from './dto/user/ChangeUserRoleDto.js';
import { UserResponseDto } from './dto/user/UserResponseDto.js';

@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(
    @Inject(USER_SERVICE_PORT)
    private readonly userService: IUserService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Tạo tài khoản người dùng mới' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Người dùng đã được tạo thành công.',
    type: UserResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu người dùng không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Email hoặc username đã tồn tại.' })
  async create(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
    try {
      const created = await this.userService.create(dto);
      return UserResponseDto.fromDomain(created);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách người dùng' })
  @ApiQuery({
    name: 'includeDeleted',
    required: false,
    type: Boolean,
    description: 'Có bao gồm tài khoản đã xóa mềm hay không (mặc định: false)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Danh sách người dùng.',
    type: [UserResponseDto],
  })
  async findAll(@Query('includeDeleted') includeDeleted?: string): Promise<UserResponseDto[]> {
    const users = await this.userService.getAll(includeDeleted === 'true');
    return users.map((user) => UserResponseDto.fromDomain(user));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy thông tin chi tiết một người dùng theo ID' })
  @ApiParam({ name: 'id', description: 'Mã ID của người dùng', type: String })
  @ApiQuery({
    name: 'includeDeleted',
    required: false,
    type: Boolean,
    description: 'Cho phép xem cả tài khoản đã xóa mềm',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Thông tin chi tiết người dùng.',
    type: UserResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy người dùng.' })
  async findOne(
    @Param('id') id: string,
    @Query('includeDeleted') includeDeleted?: string,
  ): Promise<UserResponseDto> {
    try {
      const user = await this.userService.getById(id, includeDeleted === 'true');
      return UserResponseDto.fromDomain(user);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/profile')
  @ApiOperation({ summary: 'Cập nhật hồ sơ cá nhân của người dùng' })
  @ApiParam({ name: 'id', description: 'Mã ID của người dùng', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Hồ sơ đã được cập nhật.',
    type: UserResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu cập nhật không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy người dùng.' })
  async updateProfile(
    @Param('id') id: string,
    @Body() dto: UpdateUserProfileDto,
  ): Promise<UserResponseDto> {
    try {
      const updated = await this.userService.updateProfile(id, dto);
      return UserResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/avatar')
  @ApiOperation({ summary: 'Cập nhật hoặc gỡ ảnh đại diện của người dùng' })
  @ApiParam({ name: 'id', description: 'Mã ID của người dùng', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Ảnh đại diện đã được cập nhật.',
    type: UserResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy người dùng.' })
  async updateAvatar(
    @Param('id') id: string,
    @Body() dto: UpdateUserAvatarDto,
  ): Promise<UserResponseDto> {
    try {
      const updated = await this.userService.updateAvatar(id, dto.avatarUrl);
      return UserResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/role')
  @ApiOperation({ summary: 'Thay đổi vai trò phân quyền của người dùng (Admin)' })
  @ApiParam({ name: 'id', description: 'Mã ID của người dùng', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Vai trò người dùng đã được cập nhật.',
    type: UserResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Vai trò không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy người dùng.' })
  async changeRole(
    @Param('id') id: string,
    @Body() dto: ChangeUserRoleDto,
  ): Promise<UserResponseDto> {
    try {
      const updated = await this.userService.changeRole(id, dto.role);
      return UserResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/ban')
  @ApiOperation({ summary: 'Khóa tài khoản người dùng vi phạm (Admin)' })
  @ApiParam({ name: 'id', description: 'Mã ID của người dùng', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Tài khoản đã bị khóa.',
    type: UserResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy người dùng.' })
  async ban(@Param('id') id: string): Promise<UserResponseDto> {
    try {
      const banned = await this.userService.ban(id);
      return UserResponseDto.fromDomain(banned);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/unban')
  @ApiOperation({ summary: 'Mở khóa tài khoản người dùng (Admin)' })
  @ApiParam({ name: 'id', description: 'Mã ID của người dùng', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Tài khoản đã được mở khóa.',
    type: UserResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy người dùng.' })
  async unban(@Param('id') id: string): Promise<UserResponseDto> {
    try {
      const unbanned = await this.userService.unban(id);
      return UserResponseDto.fromDomain(unbanned);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa mềm tài khoản người dùng' })
  @ApiParam({ name: 'id', description: 'Mã ID của người dùng', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Tài khoản đã được xóa mềm.',
    type: UserResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy người dùng.' })
  async softDelete(@Param('id') id: string): Promise<UserResponseDto> {
    try {
      const deleted = await this.userService.softDelete(id);
      return UserResponseDto.fromDomain(deleted);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Khôi phục tài khoản người dùng đã xóa mềm' })
  @ApiParam({ name: 'id', description: 'Mã ID của người dùng', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Tài khoản đã được khôi phục.',
    type: UserResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy người dùng.' })
  async restore(@Param('id') id: string): Promise<UserResponseDto> {
    try {
      const restored = await this.userService.restore(id);
      return UserResponseDto.fromDomain(restored);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private handleDomainError(error: unknown): never {
    if (error instanceof UserNotFoundException) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof UserAlreadyExistsException) {
      throw new ConflictException(error.message);
    }
    if (error instanceof InvalidUserDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
