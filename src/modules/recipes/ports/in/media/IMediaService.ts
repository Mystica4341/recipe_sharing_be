import { MediaFolder, UploadedImageResult } from '../../out/media/IMediaStorage.js';

export interface UploadImageCommand {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  size: number;
  folder: MediaFolder;
}

export interface IMediaService {
  uploadImage(command: UploadImageCommand): Promise<UploadedImageResult>;
  deleteImage(publicId: string): Promise<boolean>;
  deleteImageByUrl(url: string | null | undefined): Promise<boolean>;
}

export const MEDIA_SERVICE_PORT = Symbol('MEDIA_SERVICE_PORT');
