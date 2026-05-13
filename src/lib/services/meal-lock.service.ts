import { DateTime } from 'luxon';

const TZ = 'Asia/Dhaka';

export type MealType = 'breakfast' | 'lunch' | 'dinner';

export function isMealEditable(
  mealDate: Date,
  mealType: MealType,
  now: Date = new Date()
): boolean {
  const today = DateTime.fromJSDate(now, { zone: TZ });
  const target = DateTime.fromJSDate(mealDate, { zone: TZ }).startOf('day');

  if (target < today.startOf('day')) return false;

  const deadlines: Record<MealType, DateTime> = {
    breakfast: target.minus({ days: 1 }).set({ hour: 23, minute: 59 }),
    lunch: target.set({ hour: 11, minute: 30 }),
    dinner: target.set({ hour: 18, minute: 0 }),
  };

  return today < deadlines[mealType];
}

export function getMealDeadline(mealDate: Date, mealType: MealType): DateTime {
  const target = DateTime.fromJSDate(mealDate, { zone: TZ }).startOf('day');
  const deadlines: Record<MealType, DateTime> = {
    breakfast: target.minus({ days: 1 }).set({ hour: 23, minute: 59 }),
    lunch: target.set({ hour: 11, minute: 30 }),
    dinner: target.set({ hour: 18, minute: 0 }),
  };
  return deadlines[mealType];
}

export function nowInDhaka(): DateTime {
  return DateTime.now().setZone(TZ);
}

export function startOfMonthDhaka(year: number, month: number): Date {
  return DateTime.fromObject({ year, month, day: 1 }, { zone: TZ }).toJSDate();
}

export function endOfMonthDhaka(year: number, month: number): Date {
  return DateTime.fromObject({ year, month, day: 1 }, { zone: TZ })
    .endOf('month')
    .toJSDate();
}
