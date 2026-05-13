import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db/mongoose';
import Meal from '@/lib/db/models/Meal';
import Assignment from '@/lib/db/models/Assignment';
import Announcement from '@/lib/db/models/Announcement';
import { calculateMonthlyReport } from '@/lib/services/cost-calculator.service';
import { DateTime } from 'luxon';

const TZ = 'Asia/Dhaka';

export default async function DashboardPage() {
  const session = await auth();
  await connectDB();

  const now = DateTime.now().setZone(TZ);
  const todayStr = now.toISODate();
  const todayDate = now.startOf('day').toJSDate();
  const todayEnd = now.endOf('day').toJSDate();
  const messId = session!.user.messId!;
  const userId = session!.user.id!;
  const month = now.month;
  const year = now.year;

  const [todayMeals, todayAssignment, announcements, report] = await Promise.all([
    Meal.findOne({ mess_id: messId, user_id: userId, date: { $gte: todayDate, $lte: todayEnd } }).lean(),
    Assignment.findOne({ mess_id: messId, start_date: { $lte: todayDate }, end_date: { $gte: todayDate } })
      .populate('user_id', 'name image').lean(),
    Announcement.find({ mess_id: messId }).sort({ created_at: -1 }).limit(2)
      .populate('author_id', 'name image').lean(),
    calculateMonthlyReport(messId, year, month),
  ]);

  const userReport = report.members.find(m => m.userId === userId);

  return (
    <div>
      <div className="page-header">
        <h1>Good {now.hour < 12 ? 'morning' : now.hour < 17 ? 'afternoon' : 'evening'}, {session?.user?.name?.split(' ')[0]} 👋</h1>
        <p>{now.toFormat('cccc, dd MMMM yyyy')} · Asia/Dhaka</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">My Meals This Month</div>
          <div className="stat-value">{userReport?.meals ?? 0}</div>
          <div className="stat-sub">out of {report.totalMeals} total</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">My Cost This Month</div>
          <div className="stat-value">৳{userReport?.cost?.toFixed(0) ?? 0}</div>
          <div className="stat-sub">৳{report.costPerMeal}/meal</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Expense</div>
          <div className="stat-value">৳{report.totalExpense.toFixed(0)}</div>
          <div className="stat-sub">{now.toFormat('MMMM yyyy')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Members</div>
          <div className="stat-value">{report.members.length}</div>
          <div className="stat-sub">active this month</div>
        </div>
      </div>

      {/* Today's meals */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Today&apos;s Meals — {todayStr}</h2>
          <a href="/meals" className="btn btn-ghost btn-sm">View All →</a>
        </div>
        <div className="flex gap-3">
          {(['breakfast', 'lunch', 'dinner'] as const).map(type => {
            const isOn = todayMeals?.[type] ?? false;
            const icons = { breakfast: '🌅', lunch: '☀️', dinner: '🌙' };
            return (
              <div key={type} className={`meal-toggle ${isOn ? 'active' : ''}`} style={{ flex: 1, justifyContent: 'center' }}>
                <span>{icons[type]}</span>
                <span style={{ textTransform: 'capitalize' }}>{type}</span>
                {isOn && <span className="badge badge-green" style={{ marginLeft: 'auto' }}>On</span>}
              </div>
            );
          })}
        </div>
        <p className="dashboard-help-text">
          Go to Meals page to toggle. Deadlines: Breakfast by prev night 11:59 PM, Lunch by 11:30 AM, Dinner by 6:00 PM.
        </p>
      </div>

      <div className="flex gap-4 mt-6" style={{ flexWrap: 'wrap' }}>
        {/* Today's assignee */}
        <div className="card" style={{ flex: 1, minWidth: 260 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>🛒 Today&apos;s Bazar Duty</h2>
          {todayAssignment ? (
            <div className="assignment-banner">
              {(todayAssignment.user_id as any)?.image && (
                <img src={(todayAssignment.user_id as any).image} alt="" className="avatar" style={{ width: 44, height: 44 }} />
              )}
              <div>
                <div style={{ fontWeight: 700 }}>{(todayAssignment.user_id as any)?.name}</div>
                <div className="dashboard-assignment-subtext">Assigned for bazar duty today</div>
              </div>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 20 }}>
              <div className="empty-icon">🛒</div>
              <p>No assignment yet. Admin can generate the schedule.</p>
            </div>
          )}
        </div>

        {/* Recent announcements */}
        <div className="card" style={{ flex: 1, minWidth: 260 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>📢 Recent Announcements</h2>
            <a href="/feed" className="btn btn-ghost btn-sm">View All →</a>
          </div>
          {announcements.length === 0 ? (
            <div className="empty-state" style={{ padding: 20 }}>
              <div className="empty-icon">📢</div>
              <p>No announcements yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {announcements.map((a: any) => (
                <div key={String(a._id)} style={{ padding: '12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{a.title}</div>
                  <div className="dashboard-announcement-preview">
                    {a.body.slice(0, 80)}{a.body.length > 80 ? '…' : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
