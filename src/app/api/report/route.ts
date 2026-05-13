import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db/mongoose';
import { getAuthContext, unauthorized, badRequest } from '@/lib/middleware/with-auth';
import { MonthQuerySchema } from '@/lib/validators';
import { calculateMonthlyReport } from '@/lib/services/cost-calculator.service';

// GET /api/report?month=M&year=Y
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

  const report = await calculateMonthlyReport(
    ctx.messId,
    parsed.data.year,
    parsed.data.month
  );

  return NextResponse.json({ report });
}
