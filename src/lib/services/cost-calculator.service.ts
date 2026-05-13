import Meal from '@/lib/db/models/Meal';
import Expense from '@/lib/db/models/Expense';
import User from '@/lib/db/models/User';
import { startOfMonthDhaka, endOfMonthDhaka } from './meal-lock.service';

export interface MemberCost {
  userId: string;
  name: string;
  image?: string;
  meals: number;
  cost: number;
}

export interface MonthlyReport {
  totalMeals: number;
  totalExpense: number;
  costPerMeal: number;
  members: MemberCost[];
  month: number;
  year: number;
}

export async function calculateMonthlyReport(
  messId: string,
  year: number,
  month: number
): Promise<MonthlyReport> {
  const start = startOfMonthDhaka(year, month);
  const end = endOfMonthDhaka(year, month);

  const mealAgg = await Meal.aggregate([
    { $match: { mess_id: messId, date: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: '$user_id',
        meals: {
          $sum: {
            $add: [
              { $cond: ['$breakfast', 1, 0] },
              { $cond: ['$lunch', 1, 0] },
              { $cond: ['$dinner', 1, 0] },
            ],
          },
        },
      },
    },
  ]);

  const expenseAgg = await Expense.aggregate([
    { $match: { mess_id: messId, expense_date: { $gte: start, $lte: end } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  const totalExpense = expenseAgg[0]?.total ?? 0;
  const totalMeals = mealAgg.reduce((s: number, m: { meals: number }) => s + m.meals, 0);
  const costPerMeal =
    totalMeals > 0 ? Math.round((totalExpense / totalMeals) * 100) / 100 : 0;

  const userIds = mealAgg.map((m: { _id: string }) => m._id);
  const users = await User.find({ _id: { $in: userIds } }).lean();
  const userMap = Object.fromEntries(
    users.map((u) => [String(u._id), { name: u.name, image: u.image }])
  );

  const members: MemberCost[] = mealAgg.map((m: { _id: string; meals: number }) => ({
    userId: String(m._id),
    name: userMap[String(m._id)]?.name ?? 'Unknown',
    image: userMap[String(m._id)]?.image,
    meals: m.meals,
    cost: Math.round(m.meals * costPerMeal * 100) / 100,
  }));

  members.sort((a, b) => b.meals - a.meals);

  return { totalMeals, totalExpense, costPerMeal, members, month, year };
}
