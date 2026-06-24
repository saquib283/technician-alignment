import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withApiHandler } from '@/lib/api-auth';

/**
 * POST /api/outlets/import — Bulk import outlets from CSV
 * GET /api/outlets/import — Download CSV template
 */
export const POST = withApiHandler(
  async (ctx) => {
    const formData = await ctx.request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'CSV file is required' }, { status: 400 });
    }

    const text = await file.text();
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

    if (lines.length < 2) {
      return NextResponse.json({ error: 'CSV must have a header row and at least one data row' }, { status: 400 });
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const requiredHeaders = ['name', 'code', 'address', 'city', 'state', 'pincode', 'lat', 'long', 'contactperson', 'primaryphone', 'email'];
    const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));

    if (missingHeaders.length > 0) {
      return NextResponse.json({ error: `Missing required columns: ${missingHeaders.join(', ')}` }, { status: 400 });
    }

    const results: { line: number; status: 'created' | 'error'; error?: string; code?: string }[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => { row[h] = values[idx] || ''; });

      try {
        await prisma.outlet.create({
          data: {
            name: row.name,
            code: row.code,
            address: row.address,
            city: row.city,
            state: row.state,
            pincode: row.pincode,
            lat: parseFloat(row.lat) || 0,
            long: parseFloat(row.long) || 0,
            contactPerson: row.contactperson,
            primaryPhone: row.primaryphone,
            secondaryPhone: row.secondaryphone || null,
            email: row.email,
            operatingHours: {
              monday: { start: '09:00', end: '18:00', closed: false },
              tuesday: { start: '09:00', end: '18:00', closed: false },
              wednesday: { start: '09:00', end: '18:00', closed: false },
              thursday: { start: '09:00', end: '18:00', closed: false },
              friday: { start: '09:00', end: '18:00', closed: false },
              saturday: { start: '09:00', end: '18:00', closed: false },
              sunday: { start: '09:00', end: '18:00', closed: true },
            },
            geoFenceRadius: parseInt(row.geofenceradius || '100'),
          },
        });
        results.push({ line: i + 1, status: 'created', code: row.code });
      } catch (error: any) {
        results.push({
          line: i + 1,
          status: 'error',
          code: row.code,
          error: error?.code === 'P2002' ? 'Duplicate outlet code' : error?.message || 'Unknown error',
        });
      }
    }

    const created = results.filter((r) => r.status === 'created').length;
    const errors = results.filter((r) => r.status === 'error').length;

    return NextResponse.json({
      success: true,
      summary: { total: lines.length - 1, created, errors },
      results,
    });
  },
  { allowedRoles: ['admin', 'sub_admin'] }
);

/**
 * GET — Download CSV template for outlet bulk import
 */
export async function GET() {
  const csv = [
    'name,code,address,city,state,pincode,lat,long,contactPerson,primaryPhone,secondaryPhone,email,geoFenceRadius',
    'Demo Outlet,DEMO001,123 Main St,Mumbai,Maharashtra,400001,19.076,72.8777,John Doe,9876543210,,demo@outlet.com,100',
  ].join('\n');

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': 'attachment; filename="outlet_import_template.csv"',
    },
  });
}
