import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { getAuthContext, unauthorized, badRequest } from '@/lib/middleware/with-auth';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

// POST /api/upload — returns a signed upload preset URL
export async function POST(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  const body = await req.json();
  const { fileName, fileType } = body;

  if (!fileType?.startsWith('image/')) {
    return badRequest('Only image files are allowed');
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = `mess-receipts/${ctx.messId}`;
  const publicId = `${folder}/${ctx.userId}-${timestamp}`;

  const signature = cloudinary.utils.api_sign_request(
    { timestamp, public_id: publicId, folder },
    process.env.CLOUDINARY_API_SECRET!
  );

  return NextResponse.json({
    signature,
    timestamp,
    publicId,
    folder,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
  });
}
