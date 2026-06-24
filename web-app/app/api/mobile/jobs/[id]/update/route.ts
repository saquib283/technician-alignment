import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import { join } from 'path';
import { writeFile, mkdir } from 'fs/promises';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing or invalid authorization header' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyJwt(token) as any;

    if (!decoded || !decoded.id) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
    }

    const { id } = await params;

    // Validate if the job belongs to this technician
    const job = await prisma.job.findUnique({
      where: { id },
      select: { technicianId: true },
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    const isManager = decoded.role === 'admin' || decoded.role === 'sub_admin' || decoded.role === 'operations';
    if (!isManager && job.technicianId !== decoded.id) {
      return NextResponse.json({ error: 'Unauthorized to update this job' }, { status: 403 });
    }

    const formData = await req.formData();
    const title = (formData.get('title') as string) || '';
    const content = (formData.get('content') as string) || '';
    const uploadedFiles = formData.getAll('files[]') as File[];

    if (!title && !content && uploadedFiles.length === 0) {
      return NextResponse.json({ error: 'Must provide title, content, or files' }, { status: 400 });
    }

    const savedAssets = [];
    const uploadDir = join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });

    // Process all files locally
    for (const file of uploadedFiles) {
      if (file && file.size > 0) {
        const bytes = await file.arrayBuffer();
        const fileName = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
        await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
        
        const fileUrl = `/uploads/${fileName}`;

        // Create a MediaAsset in our database
        const asset = await prisma.mediaAsset.create({
          data: {
            url: fileUrl,
            type: file.type.startsWith('image/') ? 'image' : 
                  file.type.startsWith('video/') ? 'video' : 'document',
            uploadedBy: decoded.id,
            jobId: id,
          },
        });
        savedAssets.push(asset);
      }
    }

    // Create a JobEvent in our database
    let eventDetails = title ? title : (content ? (content.substring(0, 50) + '...') : 'Update submitted');
    if (savedAssets.length > 0) {
      eventDetails += ` (with ${savedAssets.length} file(s))`;
    }

    await prisma.jobEvent.create({
      data: {
        jobId: id,
        actorId: decoded.id,
        eventType: 'COMMENT', // Generic text/update event type
        details: eventDetails,
      },
    });

    // Fire-and-forget sync to external ticketing system
    import('@/lib/ticket-sync').then(({ syncTechnicianUpdate }) => {
      syncTechnicianUpdate(id, title, content, uploadedFiles).catch(() => {});
    });

    return NextResponse.json({ success: true, message: 'Update submitted successfully', assets: savedAssets });
  } catch (error) {
    console.error('Mobile update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
