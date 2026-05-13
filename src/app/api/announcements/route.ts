import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import Announcement from '@/lib/db/models/Announcement';
import { getAuthContext, unauthorized, badRequest, forbidden } from '@/lib/middleware/with-auth';
import { CreateAnnouncementSchema, AddCommentSchema } from '@/lib/validators';

// GET /api/announcements?page=1&limit=10
export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get('page') ?? 1));
  const limit = Math.min(50, Number(searchParams.get('limit') ?? 10));

  await connectDB();

  const [announcements, total] = await Promise.all([
    Announcement.find({ mess_id: ctx.messId })
      .populate('author_id', 'name image')
      .populate('comments.user_id', 'name image')
      .sort({ created_at: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Announcement.countDocuments({ mess_id: ctx.messId }),
  ]);

  return NextResponse.json({ announcements, total, page, limit });
}

// POST /api/announcements — admin only
export async function POST(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();
  if (ctx.role !== 'admin') return forbidden('Admin only');

  const body = await req.json();
  const parsed = CreateAnnouncementSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  await connectDB();

  const announcement = await Announcement.create({
    mess_id: ctx.messId,
    author_id: ctx.userId,
    title: parsed.data.title,
    body: parsed.data.body,
  });

  const populated = await announcement.populate('author_id', 'name image');
  return NextResponse.json({ announcement: populated }, { status: 201 });
}
