import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import Expense from '@/lib/db/models/Expense';
import { getAuthContext, unauthorized, badRequest, forbidden } from '@/lib/middleware/with-auth';
import { CreateExpenseSchema, MonthQuerySchema, UpdateExpenseSchema } from '@/lib/validators';

// GET /api/expenses?month=M&year=Y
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

  const { month, year } = parsed.data;
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  await connectDB();

  const expenses = await Expense.find({
    mess_id: ctx.messId,
    expense_date: { $gte: start, $lte: end },
  })
    .populate('user_id', 'name image')
    .sort({ expense_date: -1 })
    .lean();

  return NextResponse.json({ expenses });
}

// POST /api/expenses — submit expense
export async function POST(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  const body = await req.json();
  const parsed = CreateExpenseSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  await connectDB();

  const expense = await Expense.create({
    mess_id: ctx.messId,
    user_id: ctx.userId,
    amount: parsed.data.amount,
    description: parsed.data.description,
    expense_date: new Date(parsed.data.expense_date),
    receipt_url: parsed.data.receipt_url,
    receipt_public_id: parsed.data.receipt_public_id,
  });

  const populated = await expense.populate('user_id', 'name image');
  return NextResponse.json({ expense: populated }, { status: 201 });
}

// PATCH /api/expenses — update an existing expense (owner only)
export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext(req);
  if (!ctx) return unauthorized();

  const body = await req.json();
  const parsed = UpdateExpenseSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  await connectDB();

  const expense = await Expense.findOne({
    _id: parsed.data.expense_id,
    mess_id: ctx.messId,
  });
  if (!expense) return badRequest('Expense not found');

  if (String(expense.user_id) !== ctx.userId) {
    return forbidden('You can only update your own expenses');
  }

  expense.amount = parsed.data.amount;
  expense.description = parsed.data.description;
  expense.expense_date = new Date(parsed.data.expense_date);
  expense.receipt_url = parsed.data.receipt_url;
  expense.receipt_public_id = parsed.data.receipt_public_id;
  await expense.save();

  const populated = await expense.populate('user_id', 'name image');
  return NextResponse.json({ expense: populated });
}
