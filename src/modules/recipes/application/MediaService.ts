import { Inject, Injectable } from '@nestjs/common';
import { IMediaService, UploadImageCommand } from '../ports/in/media/IMediaService.js';
import {
  MEDIA_STORAGE_PORT,
  MediaFolder,
  UploadedImageResult,
  type IMediaStorage,
} from '../ports/out/media/IMediaStorage.js';
import { InvalidMediaFileException } from '../domain/exceptions/media/InvalidMediaFileException.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_FOLDERS = new Set<MediaFolder>(['avatars', 'recipes', 'steps']);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

@Injectable()
export class MediaService implements IMediaService {
  constructor(
    @Inject(MEDIA_STORAGE_PORT)
    private readonly mediaStorage: IMediaStorage,
  ) {}

  async uploadImage(command: UploadImageCommand): Promise<UploadedImageResult> {
    if (!command.buffer || command.buffer.length === 0 || command.size <= 0) {
      throw new InvalidMediaFileException('Uploaded image file is empty');
    }

    if (command.size > MAX_FILE_SIZE_BYTES) {
      throw new InvalidMediaFileException('Image size must not exceed 5MB');
    }

    if (!ALLOWED_MIME_TYPES.has(command.mimeType)) {
      throw new InvalidMediaFileException(
        'Unsupported image format. Allowed formats: JPEG, PNG, WebP, GIF',
      );
    }

    if (!ALLOWED_FOLDERS.has(command.folder)) {
      throw new InvalidMediaFileException(
        'Invalid target folder. Allowed folders: avatars, recipes, steps',
      );
    }

    return await this.mediaStorage.uploadImage({
      buffer: command.buffer,
      originalName: command.originalName,
      mimeType: command.mimeType,
      folder: command.folder,
    });
  }

  async deleteImage(publicId: string): Promise<boolean> {
    const trimmed = publicId?.trim();
    if (!trimmed) {
      throw new InvalidMediaFileException('publicId is required');
    }
    return await this.mediaStorage.deleteImage(trimmed);
  }
}
