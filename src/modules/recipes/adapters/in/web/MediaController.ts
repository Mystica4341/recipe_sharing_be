import {
  BadRequestException,
  Controller,
  Delete,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Query,
  ServiceUnavailableException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import {
  MEDIA_SERVICE_PORT,
  type IMediaService,
} from '../../../ports/in/media/IMediaService.js';
import { type MediaFolder } from '../../../ports/out/media/IMediaStorage.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { InvalidMediaFileException } from '../../../domain/exceptions/media/InvalidMediaFileException.js';
import { MediaStorageException } from '../../../domain/exceptions/media/MediaStorageException.js';
import { JwtAuthGuard } from '../../../../../shared/auth/JwtAuthGuard.js';
import { RolesGuard } from '../../../../../shared/auth/RolesGuard.js';
import { Roles } from '../../../../../shared/auth/RolesDecorator.js';
import { CurrentUser } from '../../../../../shared/auth/CurrentUserDecorator.js';
import { type AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';
import { UploadedMediaResponseDto } from './dto/media/UploadedMediaResponseDto.js';

@ApiTags('media')
@ApiBearerAuth('access-token')
@Controller('media')
export class MediaController {
  constructor(
    @Inject(MEDIA_SERVICE_PORT)
    private readonly mediaService: IMediaService,
  ) {}

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload ảnh lên Cloudinary (avatars: mọi user; recipes/steps: Chef & Admin)',
  })
  @ApiQuery({
    name: 'folder',
    required: false,
    enum: ['avatars', 'recipes', 'steps'],
    description: 'Thư mục đích trên Cloudinary (mặc định: recipes)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Tệp ảnh (JPEG, PNG, WebP, GIF — tối đa 5MB)',
        },
      },
    },
  })
  @ApiResponse({ status: HttpStatus.CREATED, type: UploadedMediaResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'File không hợp lệ hoặc quá 5MB.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không có quyền upload vào thư mục này.' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Cloudinary chưa được cấu hình.' })
  async uploadImage(
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query('folder') folder: MediaFolder = 'recipes',
  ): Promise<UploadedMediaResponseDto> {
    if (!file) {
      throw new BadRequestException('Image file field "file" is required');
    }

    if (
      (folder === 'recipes' || folder === 'steps') &&
      currentUser.role !== UserRole.ADMIN &&
      currentUser.role !== UserRole.CHEF
    ) {
      throw new ForbiddenException('Only CHEF or ADMIN can upload recipe or step images');
    }

    try {
      return await this.mediaService.uploadImage({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        folder,
      });
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa ảnh trên Cloudinary theo publicId (Chef / Admin)' })
  @ApiQuery({ name: 'publicId', required: true, type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã xóa ảnh.' })
  async deleteImage(@Query('publicId') publicId: string): Promise<void> {
    try {
      await this.mediaService.deleteImage(publicId);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private handleDomainError(error: unknown): never {
    if (error instanceof InvalidMediaFileException) {
      throw new BadRequestException(error.message);
    }
    if (error instanceof MediaStorageException) {
      throw new ServiceUnavailableException(error.message);
    }
    throw error;
  }
}
