import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import Meal from '@/lib/db/models/Meal';
import { getAuthContext, unauthorized, badRequest, forbidden } from '@/lib/middleware/with-auth';
import { AdminToggleMealSchema } from '@/lib/validators';
import Membership from '@/lib/db/models/Membership';
import mongoose from 'mongoose';

// PATCH /api/meals/admin — admin override (bypass deadline)
export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();
  if (ctx.role !== 'admin') return forbidden('Admin only');

  const body = await req.json();
  const parsed = AdminToggleMealSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const { mealType, value, date, userId } = parsed.data;
  if (!mongoose.Types.ObjectId.isValid(userId)) return badRequest('Invalid userId');

  // Admin override — no deadline check
  await connectDB();

  const membership = await Membership.findOne({
    mess_id: ctx.messId,
    user_id: userId,
    is_active: true,
  }).lean();
  if (!membership) return badRequest('Target user is not an active member of this mess');

  const meal = await Meal.findOneAndUpdate(
    {
      mess_id: ctx.messId,
      user_id: userId,
      date: new Date(date),
    },
    { [mealType]: value, updated_at: new Date() },
    { upsert: true, new: true }
  );

  return NextResponse.json({ meal });
}
