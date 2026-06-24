import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyJwt } from '@/lib/jwt';
import { join } from 'path';
import { writeFile, mkdir } from 'fs/promises';

export async function PUT(req: Request) {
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

    const formData = await req.formData();
    const name = formData.get('name') as string | null;
    const file = formData.get('photo') as File | null;

    if (!name && !file) {
      return NextResponse.json({ error: 'No data provided to update' }, { status: 400 });
    }

    let fileUrl: string | undefined = undefined;

    if (file) {
      const bytes = await file.arrayBuffer();
      const fileName = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
      const uploadDir = join(process.cwd(), 'public', 'uploads', 'profiles');
      
      await mkdir(uploadDir, { recursive: true });
      await writeFile(join(uploadDir, fileName), Buffer.from(bytes));
      
      fileUrl = `/uploads/profiles/${fileName}`;
    }

    const updateData: any = {};
    if (name) updateData.name = name;
    if (fileUrl) updateData.profilePhotoUrl = fileUrl;

    const updatedUser = await prisma.user.update({
      where: { id: decoded.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        profilePhotoUrl: true,
      },
    });

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Mobile profile update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
