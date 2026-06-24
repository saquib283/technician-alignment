import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyRefreshToken, signJwt, signRefreshToken } from '@/lib/jwt';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { refreshToken } = body;

    if (!refreshToken) {
      return NextResponse.json({ error: 'Refresh token is required' }, { status: 400 });
    }

    // Verify the refresh token
    const decoded = verifyRefreshToken(refreshToken) as { id: string; role: string } | null;
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid or expired refresh token' }, { status: 401 });
    }

    // Check if the refresh token matches the stored one
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, refreshToken: true, active: true, role: true, name: true },
    });

    if (!user || !user.active) {
      return NextResponse.json({ error: 'User not found or inactive' }, { status: 401 });
    }

    if (user.refreshToken !== refreshToken) {
      // Token reuse detected — invalidate all tokens for security
      await prisma.user.update({
        where: { id: decoded.id },
        data: { refreshToken: null },
      });
      return NextResponse.json({ error: 'Token reuse detected. Please login again.' }, { status: 401 });
    }

    // Issue new access + refresh tokens (token rotation)
    const newAccessToken = signJwt({ id: user.id, role: user.role, name: user.name });
    const newRefreshToken = signRefreshToken({ id: user.id, role: user.role });

    // Store new refresh token (old one is now invalid)
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: newRefreshToken },
    });

    return NextResponse.json({
      token: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
