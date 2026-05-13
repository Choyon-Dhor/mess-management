import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import Mess from '@/lib/db/models/Mess';
import User from '@/lib/db/models/User';
import Membership from '@/lib/db/models/Membership';
import { getAuthContext, unauthorized, badRequest, forbidden } from '@/lib/middleware/with-auth';
import { TransferAdminSchema } from '@/lib/validators';

// DELETE /api/mess/leave
export async function DELETE(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  await connectDB();

  const mess = await Mess.findById(ctx.messId);
  if (!mess) return badRequest('Mess not found');

  if (String(mess.admin_id) === ctx.userId) {
    return forbidden('Admin must transfer admin role before leaving');
  }

  await Membership.findOneAndUpdate(
    { mess_id: ctx.messId, user_id: ctx.userId },
    { is_active: false }
  );

  await User.findByIdAndUpdate(ctx.userId, { current_mess_id: null });

  return NextResponse.json({ message: 'Left mess successfully' });
}

// PATCH /api/mess/leave → Transfer admin
export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();
  if (ctx.role !== 'admin') return forbidden('Admins only');

  const body = await req.json();
  const parsed = TransferAdminSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  await connectDB();

  const newAdminMembership = await Membership.findOne({
    mess_id: ctx.messId,
    user_id: parsed.data.new_admin_id,
    is_active: true,
  });
  if (!newAdminMembership) return badRequest('New admin must be an active member');

  // Demote current admin
  await Membership.findOneAndUpdate(
    { mess_id: ctx.messId, user_id: ctx.userId },
    { role: 'member' }
  );

  // Promote new admin
  newAdminMembership.role = 'admin';
  await newAdminMembership.save();

  // Update mess record
  await Mess.findByIdAndUpdate(ctx.messId, { admin_id: parsed.data.new_admin_id });

  return NextResponse.json({ message: 'Admin transferred successfully' });
}
