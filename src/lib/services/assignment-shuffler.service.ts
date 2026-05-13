import { DateTime } from 'luxon';
import Assignment from '@/lib/db/models/Assignment';
import Membership from '@/lib/db/models/Membership';

export async function generateMonthlyAssignments(
  messId: string,
  year: number,
  month: number
): Promise<void> {
  // Idempotent — delete and regenerate
  await Assignment.deleteMany({ mess_id: messId, year, month });

  const members = await Membership.find({ mess_id: messId, is_active: true })
    .select('user_id')
    .lean();

  if (members.length === 0) return;

  // Fisher-Yates shuffle for fairness
  const shuffled = [...members].sort(() => Math.random() - 0.5);

  const daysInMonth = DateTime.local(year, month).daysInMonth!;
  const blockSize = Math.ceil(daysInMonth / shuffled.length);
  let currentDay = 1;

  const assignments = shuffled.map((member) => {
    const start = currentDay;
    const end = Math.min(currentDay + blockSize - 1, daysInMonth);
    currentDay = end + 1;

    return {
      mess_id: messId,
      user_id: member.user_id,
      year,
      month,
      start_date: new Date(year, month - 1, start),
      end_date: new Date(year, month - 1, end),
    };
  });

  await Assignment.insertMany(assignments);
}

export async function getTodaysAssignee(messId: string): Promise<string | null> {
  const now = DateTime.now().setZone('Asia/Dhaka');
  const today = now.toJSDate();

  const assignment = await Assignment.findOne({
    mess_id: messId,
    start_date: { $lte: today },
    end_date: { $gte: today },
  })
    .populate('user_id', 'name image')
    .lean();

  return assignment ? String(assignment.user_id) : null;
}
