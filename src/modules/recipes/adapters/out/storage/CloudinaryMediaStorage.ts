import { Injectable } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import {
  IMediaStorage,
  UploadedImageResult,
  UploadImageInput,
} from '../../../ports/out/media/IMediaStorage.js';
import { MediaStorageException } from '../../../domain/exceptions/media/MediaStorageException.js';

@Injectable()
export class CloudinaryMediaStorage implements IMediaStorage {
  private ensureConfigured(): void {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
      throw new MediaStorageException(
        'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in recipe_sharing_be/.env',
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }

  async uploadImage(input: UploadImageInput): Promise<UploadedImageResult> {
    this.ensureConfigured();

    const folderPrefix = process.env.CLOUDINARY_FOLDER_PREFIX?.trim() || 'recipe-sharing';
    const targetFolder = `${folderPrefix}/${input.folder}`;

    return await new Promise<UploadedImageResult>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: targetFolder,
          resource_type: 'image',
        },
        (error, result) => {
          if (error || !result) {
            reject(
              new MediaStorageException(
                error?.message || 'Failed to upload image to Cloudinary',
              ),
            );
            return;
          }

          const optimizedUrl = cloudinary.url(result.public_id, {
            secure: true,
            fetch_format: 'auto',
            quality: 'auto',
          });

          resolve({
            url: optimizedUrl || result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
          });
        },
      );

      uploadStream.end(input.buffer);
    });
  }

  async deleteImage(publicId: string): Promise<boolean> {
    this.ensureConfigured();
    try {
      const result = (await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
      })) as { result?: string };
      return result.result === 'ok' || result.result === 'not found';
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete image';
      throw new MediaStorageException(message);
    }
  }
}
