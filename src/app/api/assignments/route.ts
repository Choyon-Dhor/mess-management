import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import Assignment from '@/lib/db/models/Assignment';
import { getAuthContext, unauthorized, badRequest, forbidden } from '@/lib/middleware/with-auth';
import { MonthQuerySchema } from '@/lib/validators';
import { generateMonthlyAssignments } from '@/lib/services/assignment-shuffler.service';

// GET /api/assignments?month=M&year=Y
export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  const { searchParams } = new URL(req.url);
  const now = new Date();
  const parsed = MonthQuerySchema.safeParse({
    month: searchParams.get('month') ?? now.getMonth() + 1,
    year: searchParams.get('year') ?? now.getFullYear(),
  });
  if (!parsed.success) return badRequest(parsed.error.message);

  await connectDB();

  const assignments = await Assignment.find({
    mess_id: ctx.messId,
    year: parsed.data.year,
    month: parsed.data.month,
  })
    .populate('user_id', 'name image')
    .sort({ start_date: 1 })
    .lean();

  return NextResponse.json({ assignments });
}

// POST /api/assignments/generate — admin triggers monthly shuffle
export async function POST(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();
  if (ctx.role !== 'admin') return forbidden('Admin only');

  const body = await req.json();
  const parsed = MonthQuerySchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  await connectDB();
  await generateMonthlyAssignments(ctx.messId, parsed.data.year, parsed.data.month);

  const assignments = await Assignment.find({
    mess_id: ctx.messId,
    year: parsed.data.year,
    month: parsed.data.month,
  })
    .populate('user_id', 'name image')
    .sort({ start_date: 1 })
    .lean();

  return NextResponse.json({ assignments }, { status: 201 });
}
