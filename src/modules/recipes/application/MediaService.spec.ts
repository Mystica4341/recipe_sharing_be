import { beforeEach, describe, expect, it } from 'vitest';
import { MediaService } from './MediaService.js';
import {
  IMediaStorage,
  MediaFolder,
  UploadedImageResult,
  UploadImageInput,
} from '../ports/out/media/IMediaStorage.js';
import { InvalidMediaFileException } from '../domain/exceptions/media/InvalidMediaFileException.js';

class FakeMediaStorage implements IMediaStorage {
  uploaded: UploadImageInput[] = [];
  deleted: string[] = [];

  async uploadImage(input: UploadImageInput): Promise<UploadedImageResult> {
    this.uploaded.push(input);
    return await Promise.resolve({
      url: `https://res.cloudinary.com/test/image/upload/recipe-sharing/${input.folder}/${input.originalName}`,
      publicId: `recipe-sharing/${input.folder}/mock-id`,
      width: 1200,
      height: 800,
      format: 'webp',
      bytes: input.buffer.length,
    });
  }

  async deleteImage(publicId: string): Promise<boolean> {
    this.deleted.push(publicId);
    return await Promise.resolve(true);
  }
}

describe('MediaService', () => {
  let storage: FakeMediaStorage;
  let mediaService: MediaService;

  beforeEach(() => {
    storage = new FakeMediaStorage();
    mediaService = new MediaService(storage);
  });

  it('uploads a valid image to the requested folder', async () => {
    const buffer = Buffer.from('fake-image-bytes');
    const result = await mediaService.uploadImage({
      buffer,
      originalName: 'pho.jpg',
      mimeType: 'image/jpeg',
      size: buffer.length,
      folder: 'recipes',
    });

    expect(result.url).toContain('/recipes/pho.jpg');
    expect(result.publicId).toBe('recipe-sharing/recipes/mock-id');
    expect(storage.uploaded).toHaveLength(1);
  });

  it('rejects empty files, unsupported mime types, oversized files (>5MB), and invalid folders', async () => {
    await expect(
      mediaService.uploadImage({
        buffer: Buffer.alloc(0),
        originalName: 'empty.png',
        mimeType: 'image/png',
        size: 0,
        folder: 'avatars',
      }),
    ).rejects.toThrow(InvalidMediaFileException);

    await expect(
      mediaService.uploadImage({
        buffer: Buffer.from('pdf-data'),
        originalName: 'doc.pdf',
        mimeType: 'application/pdf',
        size: 8,
        folder: 'recipes',
      }),
    ).rejects.toThrow(InvalidMediaFileException);

    await expect(
      mediaService.uploadImage({
        buffer: Buffer.from('big'),
        originalName: 'huge.png',
        mimeType: 'image/png',
        size: 6 * 1024 * 1024,
        folder: 'steps',
      }),
    ).rejects.toThrow(InvalidMediaFileException);

    await expect(
      mediaService.uploadImage({
        buffer: Buffer.from('img'),
        originalName: 'a.png',
        mimeType: 'image/png',
        size: 3,
        folder: 'unknown' as MediaFolder,
      }),
    ).rejects.toThrow(InvalidMediaFileException);
  });

  it('deletes image by publicId and rejects blank publicId', async () => {
    await expect(mediaService.deleteImage('   ')).rejects.toThrow(InvalidMediaFileException);
    const ok = await mediaService.deleteImage('recipe-sharing/recipes/abc');
    expect(ok).toBe(true);
    expect(storage.deleted).toEqual(['recipe-sharing/recipes/abc']);
  });

  it('extracts and deletes only managed Cloudinary URLs under recipe-sharing/*', async () => {
    const prevCloud = process.env.CLOUDINARY_CLOUD_NAME;
    process.env.CLOUDINARY_CLOUD_NAME = 'mycloud';
    try {
      const managedUrl =
        'https://res.cloudinary.com/mycloud/image/upload/f_auto,q_auto/v1/recipe-sharing/recipes/dish123.webp?_a=123';
      expect(MediaService.extractManagedPublicId(managedUrl)).toBe(
        'recipe-sharing/recipes/dish123',
      );

      // Must ignore Unsplash, Google avatars, demo cloud, and foreign clouds
      expect(
        MediaService.extractManagedPublicId(
          'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43',
        ),
      ).toBeNull();
      expect(
        MediaService.extractManagedPublicId('https://lh3.googleusercontent.com/a/avatar'),
      ).toBeNull();
      expect(
        MediaService.extractManagedPublicId(
          'https://res.cloudinary.com/demo/image/upload/v1/recipe-sharing/avatars/a.jpg',
        ),
      ).toBeNull();
      expect(
        MediaService.extractManagedPublicId(
          'https://res.cloudinary.com/othercloud/image/upload/v1/recipe-sharing/recipes/x.jpg',
        ),
      ).toBeNull();

      const deletedManaged = await mediaService.deleteImageByUrl(managedUrl);
      expect(deletedManaged).toBe(true);
      expect(storage.deleted).toEqual(['recipe-sharing/recipes/dish123']);

      const deletedExternal = await mediaService.deleteImageByUrl(
        'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43',
      );
      expect(deletedExternal).toBe(false);
      expect(storage.deleted).toHaveLength(1);
    } finally {
      if (prevCloud === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
      else process.env.CLOUDINARY_CLOUD_NAME = prevCloud;
    }
  });
});
