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

  /**
   * Best-effort cleanup of a Cloudinary image URL managed by this app.
   * Ignores external URLs (Unsplash, Google OAuth, demo links) and never throws on cleanup failure.
   */
  async deleteImageByUrl(url: string | null | undefined): Promise<boolean> {
    const publicId = MediaService.extractManagedPublicId(url);
    if (!publicId) return false;
    try {
      return await this.mediaStorage.deleteImage(publicId);
    } catch {
      return false;
    }
  }

  /**
   * Extracts the Cloudinary publicId ONLY if the URL belongs to this app's configured cloud
   * and resides under `recipe-sharing/{avatars|recipes|steps}/`.
   */
  static extractManagedPublicId(url: string | null | undefined): string | null {
    if (!url || !url.trim()) return null;
    try {
      const parsed = new URL(url.trim());
      if (parsed.hostname.toLowerCase() !== 'res.cloudinary.com') {
        return null;
      }

      const pathSegments = parsed.pathname.split('/').filter(Boolean);
      if (pathSegments.length < 4) return null;

      const urlCloudName = pathSegments[0];
      if (!urlCloudName || urlCloudName.toLowerCase() === 'demo') return null;

      const configuredCloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
      if (configuredCloudName && urlCloudName !== configuredCloudName) {
        return null;
      }

      const folderIndex = pathSegments.findIndex((seg) => seg === 'recipe-sharing');
      if (folderIndex === -1 || folderIndex + 2 >= pathSegments.length) {
        return null;
      }

      const subFolder = pathSegments[folderIndex + 1] as MediaFolder;
      if (!ALLOWED_FOLDERS.has(subFolder)) {
        return null;
      }

      const rawPublicId = pathSegments.slice(folderIndex).join('/');
      return rawPublicId.replace(/\.[a-z0-9]{2,5}$/i, '');
    } catch {
      return null;
    }
  }
}
