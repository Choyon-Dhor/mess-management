import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import Mess from '@/lib/db/models/Mess';
import User from '@/lib/db/models/User';
import Membership from '@/lib/db/models/Membership';
import { getAuthContext, unauthorized, badRequest, notFound, forbidden } from '@/lib/middleware/with-auth';
import { JoinMessSchema } from '@/lib/validators';

import { auth } from '@/lib/auth';

// POST /api/mess/join
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();
  const userId = session.user.id;

  const body = await req.json();
  const parsed = JoinMessSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  await connectDB();

  const mess = await Mess.findOne({ invite_code: parsed.data.invite_code });
  if (!mess) return notFound('Invalid invite code');

  // Upsert membership
  const existing = await Membership.findOne({ mess_id: mess._id, user_id: userId });
  if (existing && existing.is_active) {
    return badRequest('Already a member of this mess');
  }

  if (existing) {
    existing.is_active = true;
    await existing.save();
  } else {
    await Membership.create({
      mess_id: mess._id,
      user_id: userId,
      role: 'member',
      is_active: true,
    });
  }

  await User.findByIdAndUpdate(userId, { current_mess_id: mess._id });

  return NextResponse.json({ mess }, { status: 200 });
}
