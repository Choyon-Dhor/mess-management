'use client';
import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { isMealEditable } from '@/lib/services/meal-lock.service';

type MealType = 'breakfast' | 'lunch' | 'dinner';

interface MealRecord {
  _id: string;
  user_id: { _id: string; name: string; image?: string };
  date: string;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
}

interface MessMember {
  user_id: { _id: string; name: string; image?: string };
  role: 'admin' | 'member';
}

export default function MealsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'admin';

  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [meals, setMeals] = useState<MealRecord[]>([]);
  const [members, setMembers] = useState<MessMember[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  const fetchMeals = useCallback(async () => {
    setLoading(true);
    const query = new URLSearchParams({ month: String(month), year: String(year) });
    if (isAdmin && selectedUserId) query.set('userId', selectedUserId);

    const res = await fetch(`/api/meals?${query.toString()}`);
    const data = await res.json();
    setMeals(data.meals || []);
    setLoading(false);
  }, [month, year, isAdmin, selectedUserId]);

  const fetchMembers = useCallback(async () => {
    if (!isAdmin) return;
    const res = await fetch('/api/mess');
    const data = await res.json();
    const fetchedMembers = (data.members || []) as MessMember[];
    setMembers(fetchedMembers);
    if (!selectedUserId && fetchedMembers.length > 0) {
      setSelectedUserId(String(fetchedMembers[0].user_id._id));
    }
  }, [isAdmin, selectedUserId]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);
  useEffect(() => { fetchMeals(); }, [fetchMeals]);

  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
  const today = new Date(); today.setHours(0,0,0,0);

  const getMealForDay = (day: number) => {
    const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    return meals.find(m => m.date?.startsWith(dateStr));
  };

  const handleToggle = async (day: number, mealType: MealType, currentValue: boolean) => {
    const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const mealDate = new Date(dateStr);
    if (!isAdmin && !isMealEditable(mealDate, mealType)) return;
    const key = `${day}-${mealType}`;
    setToggling(key);
    try {
      const endpoint = isAdmin ? '/api/meals/admin' : '/api/meals';
      const payload: Record<string, unknown> = { date: dateStr, mealType, value: !currentValue };
      if (isAdmin) payload.userId = selectedUserId;

      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) fetchMeals();
    } finally { setToggling(null); }
  };

  const mealIcons: Record<MealType, string> = { breakfast: '🌅', lunch: '☀️', dinner: '🌙' };
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return (
    <div>
      <div className="page-header">
        <h1>🍽️ Meal Tracker</h1>
        <p>
          {isAdmin
            ? 'Admin mode: select any member and update meals for any date, including past days.'
            : 'Toggle your meals before the daily deadlines. Locked meals show 🔒.'}
        </p>
      </div>

      {isAdmin && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="form-group" style={{ maxWidth: 320 }}>
            <label className="form-label">Manage meals for member</label>
            <select
              className="form-input"
              value={selectedUserId}
              onChange={e => setSelectedUserId(e.target.value)}
            >
              {members.map(m => (
                <option key={m.user_id._id} value={m.user_id._id}>
                  {m.user_id.name}{m.role === 'admin' ? ' (admin)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Month Navigator */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="flex items-center justify-between">
          <button className="btn btn-outline btn-sm" onClick={() => { if (month === 1) { setMonth(12); setYear(y => y-1); } else setMonth(m => m-1); }}>← Prev</button>
          <h2 style={{ fontWeight: 700, fontSize: 18 }}>{monthNames[month-1]} {year}</h2>
          <button className="btn btn-outline btn-sm" onClick={() => { if (month === 12) { setMonth(1); setYear(y => y+1); } else setMonth(m => m+1); }}>Next →</button>
        </div>
      </div>

      {/* Deadline reminder */}
      <div className="alert alert-info" style={{ marginBottom: 20 }}>
        ⏰ Deadlines: <strong>Breakfast</strong> prev night 11:59 PM · <strong>Lunch</strong> same day 11:30 AM · <strong>Dinner</strong> same day 6:00 PM (Asia/Dhaka)
      </div>

      {/* Day headers */}
      <div className="month-grid" style={{ marginBottom: 4 }}>
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
          <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', padding: '4px 0' }}>{d}</div>
        ))}
      </div>

      {loading ? (
        <div className="month-grid">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 80, borderRadius: 8 }} />
          ))}
        </div>
      ) : (
        <div className="month-grid">
          {/* Empty cells before first day */}
          {Array.from({ length: firstDayOfWeek }).map((_, i) => <div key={`empty-${i}`} />)}

          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
            const dayDate = new Date(year, month - 1, day);
            dayDate.setHours(0,0,0,0);
            const isToday = dayDate.getTime() === today.getTime();
            const meal = getMealForDay(day);
            const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
            const mealDate = new Date(dateStr);

            return (
              <div key={day} className={`day-card ${isToday ? 'today' : ''}`}>
                <div className="day-num">{day}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 4 }}>
                  {(['breakfast','lunch','dinner'] as MealType[]).map(type => {
                    const isOn = meal?.[type] ?? false;
                    const editable = isAdmin || isMealEditable(mealDate, type);
                    const key = `${day}-${type}`;
                    return (
                      <button
                        key={type}
                        className={`meal-toggle ${isOn ? 'active' : ''} ${!editable ? 'locked' : ''}`}
                        style={{ padding: '3px 6px', fontSize: 11, justifyContent: 'flex-start', gap: 4 }}
                        onClick={() => editable && handleToggle(day, type, isOn)}
                        disabled={!editable || toggling === key}
                        title={!editable ? 'Deadline passed 🔒' : `Toggle ${type}`}
                        id={`meal-${day}-${type}`}
                      >
                        <span>{editable ? mealIcons[type] : '🔒'}</span>
                        <span style={{ textTransform: 'capitalize', fontSize: 10 }}>{type.slice(0,1).toUpperCase()}</span>
                        {isOn && <div className="meal-dot on" style={{ marginLeft: 'auto' }} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
