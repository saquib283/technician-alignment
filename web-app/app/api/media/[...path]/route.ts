import { NextResponse } from 'next/server';
import { readPrivateFile, verifySignedUrl } from '@/lib/storage';
import { lookup } from 'mime-types';

/**
 * GET /api/media/[...path] — Serve private files with signed URL validation
 */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await params;
    const filePath = path.join('/');

    const { searchParams } = new URL(req.url);
    const expires = searchParams.get('expires');
    const sig = searchParams.get('sig');

    if (!expires || !sig) {
      return NextResponse.json({ error: 'Missing signature parameters' }, { status: 403 });
    }

    if (!verifySignedUrl(filePath, expires, sig)) {
      return NextResponse.json({ error: 'Invalid or expired signed URL' }, { status: 403 });
    }

    const fileBuffer = await readPrivateFile(filePath);
    const mimeType = lookup(filePath) || 'application/octet-stream';

    return new Response(fileBuffer as any, {
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error: any) {
    if (error?.code === 'ENOENT') {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
