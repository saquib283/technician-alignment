import { writeFile, mkdir, readFile, unlink } from 'fs/promises';
import { join } from 'path';
import crypto from 'crypto';

const PRIVATE_UPLOAD_DIR = join(process.cwd(), 'private-uploads');
const SIGNING_SECRET = process.env.NEXTAUTH_SECRET || 'fallback-secret';
const SIGNED_URL_TTL = 3600; // 1 hour

/**
 * Upload a file to private storage.
 * Returns the relative storage path (not a public URL).
 */
export async function uploadFile(file: Buffer, fileName: string, subDir?: string): Promise<string> {
  const dir = subDir ? join(PRIVATE_UPLOAD_DIR, subDir) : PRIVATE_UPLOAD_DIR;
  await mkdir(dir, { recursive: true });

  const safeName = `${Date.now()}-${fileName.replace(/\s/g, '_')}`;
  const filePath = join(dir, safeName);
  await writeFile(filePath, file);

  return subDir ? `${subDir}/${safeName}` : safeName;
}

/**
 * Read a file from private storage.
 */
export async function readPrivateFile(path: string): Promise<Buffer> {
  const fullPath = join(PRIVATE_UPLOAD_DIR, path);
  return readFile(fullPath);
}

/**
 * Delete a file from private storage.
 */
export async function deleteFile(path: string): Promise<void> {
  const fullPath = join(PRIVATE_UPLOAD_DIR, path);
  await unlink(fullPath);
}

/**
 * Generate a time-limited signed URL for private file access.
 */
export function getSignedUrl(path: string, ttlSeconds: number = SIGNED_URL_TTL): string {
  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${path}:${expires}`;
  const signature = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(payload)
    .digest('hex');

  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  return `${baseUrl}/api/media/${path}?expires=${expires}&sig=${signature}`;
}

/**
 * Verify a signed URL's signature and expiry.
 */
export function verifySignedUrl(path: string, expires: string, signature: string): boolean {
  const now = Math.floor(Date.now() / 1000);
  const expiry = parseInt(expires, 10);

  if (isNaN(expiry) || now > expiry) return false;

  const payload = `${path}:${expires}`;
  const expected = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
