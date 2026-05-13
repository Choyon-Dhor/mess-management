import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import Meal from '@/lib/db/models/Meal';
import { getAuthContext, unauthorized, badRequest, forbidden } from '@/lib/middleware/with-auth';
import { ToggleMealSchema, MonthQuerySchema } from '@/lib/validators';
import { isMealEditable } from '@/lib/services/meal-lock.service';
import mongoose from 'mongoose';

// GET /api/meals?date=YYYY-MM-DD  OR  /api/meals?month=M&year=Y
export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  await connectDB();
  const { searchParams } = new URL(req.url);
  const requestedUserId = searchParams.get('userId');
  let targetUserId = ctx.userId;

  if (requestedUserId) {
    if (ctx.role !== 'admin') {
      if (requestedUserId !== ctx.userId) return forbidden('You can only access your own meals');
    } else {
      if (!mongoose.Types.ObjectId.isValid(requestedUserId)) {
        return badRequest('Invalid userId');
      }
      targetUserId = requestedUserId;
    }
  }

  if (searchParams.has('month')) {
    const parsed = MonthQuerySchema.safeParse({
      month: searchParams.get('month'),
      year: searchParams.get('year') ?? new Date().getFullYear(),
    });
    if (!parsed.success) return badRequest(parsed.error.message);

    const { month, year } = parsed.data;
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);

    const meals = await Meal.find({
      mess_id: ctx.messId,
      user_id: targetUserId,
      date: { $gte: start, $lte: end },
    })
      .populate('user_id', 'name image')
      .lean();

    return NextResponse.json({ meals });
  }

  const date = searchParams.get('date');
  if (!date) return badRequest('date or month parameter required');

  const dayStart = new Date(date);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const meals = await Meal.find({
    mess_id: ctx.messId,
    user_id: targetUserId,
    date: { $gte: dayStart, $lte: dayEnd },
  })
    .populate('user_id', 'name image')
    .lean();

  return NextResponse.json({ meals });
}

// PATCH /api/meals — toggle meal for current user
export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  const body = await req.json();
  const parsed = ToggleMealSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const { mealType, value, date } = parsed.data;
  const mealDate = new Date(date);

  // Deadline enforcement (always server-side)
  if (!isMealEditable(mealDate, mealType)) {
    return forbidden('Meal deadline has passed');
  }

  await connectDB();

  const meal = await Meal.findOneAndUpdate(
    {
      mess_id: ctx.messId,
      user_id: ctx.userId,
      date: mealDate,
    },
    { [mealType]: value, updated_at: new Date() },
    { upsert: true, new: true }
  );

  return NextResponse.json({ meal });
}
