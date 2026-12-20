export type MediaFolder = 'avatars' | 'recipes' | 'steps';

export interface UploadImageInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  folder: MediaFolder;
}

export interface UploadedImageResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export interface IMediaStorage {
  uploadImage(input: UploadImageInput): Promise<UploadedImageResult>;
  deleteImage(publicId: string): Promise<boolean>;
}

export const MEDIA_STORAGE_PORT = Symbol('MEDIA_STORAGE_PORT');
