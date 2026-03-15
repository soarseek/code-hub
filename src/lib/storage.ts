import { S3Storage } from 'coze-coding-dev-sdk';

let storage: S3Storage | null = null;

export function getStorage() {
  if (!storage) {
    storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: '',
      secretKey: '',
      bucketName: process.env.COZE_BUCKET_NAME,
      region: 'cn-beijing',
    });
  }
  return storage;
}

export async function uploadFile(
  fileContent: Buffer,
  fileName: string,
  contentType: string
) {
  const storage = getStorage();
  return await storage.uploadFile({
    fileContent,
    fileName,
    contentType,
  });
}

export async function generatePresignedUrl(key: string, expireTime = 86400) {
  const storage = getStorage();
  return await storage.generatePresignedUrl({
    key,
    expireTime,
  });
}

export async function deleteFile(fileKey: string) {
  const storage = getStorage();
  return await storage.deleteFile({ fileKey });
}

export async function fileExists(fileKey: string) {
  const storage = getStorage();
  return await storage.fileExists({ fileKey });
}
