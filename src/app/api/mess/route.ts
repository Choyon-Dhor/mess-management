import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import Mess from '@/lib/db/models/Mess';
import User from '@/lib/db/models/User';
import Membership from '@/lib/db/models/Membership';
import { getAuthContext, unauthorized, badRequest } from '@/lib/middleware/with-auth';
import { CreateMessSchema, JoinMessSchema, TransferAdminSchema } from '@/lib/validators';

import { auth } from '@/lib/auth';

// POST /api/mess — create a new mess
export async function POST(req: NextRequest) {
  const session = await auth();
  console.log('Session in POST /api/mess:', JSON.stringify(session, null, 2));
  if (!session?.user?.id) return unauthorized();
  const userId = session.user.id;

  const body = await req.json();
  const parsed = CreateMessSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  await connectDB();

  const mess = await Mess.create({
    name: parsed.data.name,
    admin_id: userId,
  });

  await Membership.create({
    mess_id: mess._id,
    user_id: userId,
    role: 'admin',
    is_active: true,
  });

  await User.findByIdAndUpdate(userId, { current_mess_id: mess._id });

  return NextResponse.json({ mess }, { status: 201 });
}

// GET /api/mess/members
export async function GET(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  await connectDB();

  const members = await Membership.find({ mess_id: ctx.messId, is_active: true })
    .populate('user_id', 'name email image')
    .lean();

  return NextResponse.json({ members });
}
