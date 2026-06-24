import { NextResponse } from 'next/server';
import { prisma as db } from '@/lib/prisma';
import path from 'path';
import fs from 'fs';
let modelsLoaded = false;
let faceapi: any;
let canvasLib: any;

async function loadModels() {
  if (modelsLoaded) return;
  faceapi = require('@vladmandic/face-api');
  canvasLib = require('canvas');
  faceapi.env.monkeyPatch({ Canvas: canvasLib.Canvas, Image: canvasLib.Image, ImageData: canvasLib.ImageData } as any);

  const modelsPath = path.join(process.cwd(), 'public', 'models');
  await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
  modelsLoaded = true;
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const user = await db.user.findFirst({ where: { refreshToken: token } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const body = await req.json();
    const { imageBase64, lat, lng, type } = body; // type is 'in' or 'out'

    if (!imageBase64 || lat === undefined || lng === undefined || !type) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Load models
    await loadModels();

    // The user's reference photo
    if (!user.profilePhotoUrl) {
      return NextResponse.json({ error: 'User does not have a registered profile photo for biometric matching' }, { status: 400 });
    }

    // Attempt to load user profile photo
    // For local dev, profilePhotoUrl might be a relative path or absolute URL
    let referenceImage;
    try {
      if (user.profilePhotoUrl.startsWith('http')) {
        referenceImage = await canvasLib.loadImage(user.profilePhotoUrl);
      } else {
        referenceImage = await canvasLib.loadImage(path.join(process.cwd(), 'public', user.profilePhotoUrl));
      }
    } catch (e) {
      console.error('Failed to load reference photo', e);
      return NextResponse.json({ error: 'Failed to load reference profile photo' }, { status: 500 });
    }

    // Load selfie image
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const selfieImage = await canvasLib.loadImage(buffer);

    // Get descriptors
    const refResult = await faceapi.detectSingleFace(referenceImage as any).withFaceLandmarks().withFaceDescriptor();
    if (!refResult) {
      return NextResponse.json({ error: 'Could not detect a face in your registered profile photo' }, { status: 400 });
    }

    const selfieResult = await faceapi.detectSingleFace(selfieImage as any).withFaceLandmarks().withFaceDescriptor();
    if (!selfieResult) {
      return NextResponse.json({ error: 'Could not detect a face in the captured selfie' }, { status: 400 });
    }

    // Compare
    const distance = faceapi.euclideanDistance(refResult.descriptor, selfieResult.descriptor);
    const THRESHOLD = 0.45; // lower is better and much stricter
    const isMatch = distance < THRESHOLD;
    const confidence = Math.max(0, 100 - (distance * 100));

    if (!isMatch) {
      return NextResponse.json({ error: 'Face recognition failed: Identity mismatch' }, { status: 403 });
    }

    // Save selfie
    const fileName = `${user.id}_${Date.now()}.jpg`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'punches');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadDir, fileName), buffer);
    const facePhotoUrl = `/uploads/punches/${fileName}`;

    // Update database Punch record
    let punch;
    if (type === 'in') {
      // Create new punch
      punch = await db.punch.create({
        data: {
          userId: user.id,
          punchInLat: lat,
          punchInLong: lng,
          faceVerified: true,
          faceConfidence: confidence,
          facePhotoUrl: facePhotoUrl,
        }
      });
    } else {
      // Find today's open punch
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      punch = await db.punch.findFirst({
        where: {
          userId: user.id,
          punchInAt: { gte: today },
          punchOutAt: null,
        },
        orderBy: { punchInAt: 'desc' }
      });

      if (!punch) {
        return NextResponse.json({ error: 'No active punch found for today' }, { status: 400 });
      }

      punch = await db.punch.update({
        where: { id: punch.id },
        data: {
          punchOutAt: new Date(),
          punchOutLat: lat,
          punchOutLong: lng,
        }
      });
    }

    return NextResponse.json({ success: true, punch, matchDistance: distance });
  } catch (error) {
    console.error('Punch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
