/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { prisma } from './lib/prisma';
import { sign } from 'jsonwebtoken';
import fetch, { FormData, File, Blob } from 'node-fetch';

async function run() {
  // Find a job with a technician and externalTicketId
  const job = await prisma.job.findFirst({
    where: {
      externalTicketId: { not: null },
      technicianId: { not: null }
    },
    include: { technician: true }
  });

  if (!job) {
    console.log('No job found with an external ticket and assigned technician. Exiting test.');
    process.exit(0);
  }

  console.log(`Using Job ID: ${job.id}, Technician ID: ${job.technician.id}`);

  // Generate JWT token
  const token = sign(
    { id: job.technician.id, email: job.technician.email, role: job.technician.role },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: '1h' }
  );

  const fd = new FormData();
  fd.append('title', 'Test API Endpoint');
  fd.append('content', 'Testing the newly implemented /update endpoint with a mock photo.');
  
  // Attach a mock file using Blob
  const mockBlob = new Blob(['Mock image data'], { type: 'image/png' });
  const mockFile = new File([mockBlob], 'test_image.png', { type: 'image/png' });
  fd.append('files[]', mockFile);

  console.log('Sending request to http://localhost:3000/api/mobile/jobs/' + job.id + '/update');
  
  try {
    const res = await fetch(`http://localhost:3000/api/mobile/jobs/${job.id}/update`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: fd
    });

    const data = await res.json();
    console.log('Response Status:', res.status);
    console.log('Response Body:', data);
  } catch (err) {
    console.error('Request failed', err);
  } finally {
    await prisma.$disconnect();
  }
}

run();
