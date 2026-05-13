import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import Announcement from '@/lib/db/models/Announcement';
import { getAuthContext, unauthorized, badRequest, notFound } from '@/lib/middleware/with-auth';
import { AddCommentSchema } from '@/lib/validators';
import mongoose from 'mongoose';

// POST /api/announcements/[id]/comments
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return badRequest('Invalid ID');

  const body = await req.json();
  const parsed = AddCommentSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  await connectDB();

  const announcement = await Announcement.findOneAndUpdate(
    { _id: id, mess_id: ctx.messId },
    {
      $push: {
        comments: {
          user_id: ctx.userId,
          text: parsed.data.text,
          created_at: new Date(),
        },
      },
    },
    { new: true }
  ).populate('comments.user_id', 'name image');

  if (!announcement) return notFound('Announcement not found');

  const lastComment = announcement.comments[announcement.comments.length - 1];
  return NextResponse.json({ comment: lastComment }, { status: 201 });
}
