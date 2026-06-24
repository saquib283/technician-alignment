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
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Process the file
    const bytes = await file.arrayBuffer();
    const fileName = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
    const uploadDir = join(process.cwd(), 'public', 'uploads');
    
    await mkdir(uploadDir, { recursive: true });
    await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
    
    const fileUrl = `/uploads/${fileName}`;

    // Create a MediaAsset
    const asset = await prisma.mediaAsset.create({
      data: {
        url: fileUrl,
        type: 'image',
        uploadedBy: decoded.id,
        jobId: id,
      },
    });

    // Create a JobEvent
    await prisma.jobEvent.create({
      data: {
        jobId: id,
        actorId: decoded.id,
        eventType: 'PHOTO_UPLOAD',
        details: `Uploaded verification photo: ${fileName}`,
      },
    });

    // Fire-and-forget sync to external ticketing system
    import('@/lib/ticket-sync').then(({ syncTechnicianUpdate }) => {
      syncTechnicianUpdate(id, 'Photo Upload', `Uploaded verification photo: ${file.name}`, [file]).catch(() => {});
    });

    return NextResponse.json({ success: true, asset });
  } catch (error) {
    console.error('Mobile photo upload error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
