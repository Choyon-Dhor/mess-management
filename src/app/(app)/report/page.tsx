'use client';
import { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface MemberCost {
  userId: string; name: string; image?: string; meals: number; cost: number;
}
interface Report {
  totalMeals: number; totalExpense: number; costPerMeal: number;
  members: MemberCost[]; month: number; year: number;
}

const COLORS = ['#6c63ff','#a78bfa','#818cf8','#c4b5fd','#7c3aed'];
const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function exportCSV(report: Report) {
  const rows = [
    ['Name','Meals','Cost (৳)'],
    ...report.members.map(m => [m.name, m.meals, m.cost]),
    ['TOTAL', report.totalMeals, report.totalExpense],
    ['Cost/Meal', '', report.costPerMeal],
  ];
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mess-report-${report.year}-${report.month}.csv`;
  a.click();
}

export default function ReportPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/report?month=${month}&year=${year}`);
    const data = await res.json();
    setReport(data.report || null);
    setLoading(false);
  }, [month, year]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1>📈 Monthly Report</h1>
            <p>Full cost breakdown and meal statistics.</p>
          </div>
          {report && (
            <button className="btn btn-outline" onClick={() => exportCSV(report)} id="export-csv-btn">
              ⬇️ Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Month nav */}
      <div className="flex items-center gap-3" style={{ marginBottom: 20 }}>
        <button className="btn btn-outline btn-sm" onClick={() => { if(month===1){setMonth(12);setYear(y=>y-1);}else setMonth(m=>m-1); }}>←</button>
        <span style={{ fontWeight: 700, fontSize: 16 }}>{monthNames[month-1]} {year}</span>
        <button className="btn btn-outline btn-sm" onClick={() => { if(month===12){setMonth(1);setYear(y=>y+1);}else setMonth(m=>m+1); }}>→</button>
      </div>

      {loading ? (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          {[1,2,3].map(i=><div key={i} className="skeleton" style={{height:80}}/>)}
        </div>
      ) : !report ? (
        <div className="empty-state"><div className="empty-icon">📈</div><h3>No data</h3><p>No meals or expenses recorded for this month.</p></div>
      ) : (
        <>
          {/* Summary banners */}
          <div className="stats-grid" style={{ marginBottom: 24 }}>
            <div className="stat-card">
              <div className="stat-label">Total Expense</div>
              <div className="stat-value">৳{report.totalExpense.toLocaleString()}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Meals</div>
              <div className="stat-value">{report.totalMeals}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Cost Per Meal</div>
              <div className="stat-value">৳{report.costPerMeal}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Members</div>
              <div className="stat-value">{report.members.length}</div>
            </div>
          </div>

          {/* Bar chart */}
          <div className="card" style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Meals per Member</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={report.members} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }}
                  formatter={(val) => [`${val ?? 0} meals`, 'Meals']}
                />
                <Bar dataKey="meals" radius={[6,6,0,0]}>
                  {report.members.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Cost table */}
          <div className="card">
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Member Cost Breakdown</h2>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Meals</th>
                    <th>Cost (৳)</th>
                    <th>Share %</th>
                  </tr>
                </thead>
                <tbody>
                  {report.members.map(m => (
                    <tr key={m.userId}>
                      <td>
                        <div className="flex items-center gap-2">
                          {m.image
                            ? <img src={m.image} alt="" className="avatar" style={{ width:32,height:32 }} />
                            : <div style={{width:32,height:32,borderRadius:'50%',background:'var(--accent-subtle)',display:'flex',alignItems:'center',justifyContent:'center'}}>👤</div>
                          }
                          <span style={{ fontWeight: 600 }}>{m.name}</span>
                        </div>
                      </td>
                      <td>{m.meals}</td>
                      <td style={{ fontWeight: 700 }}>৳{m.cost.toLocaleString()}</td>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap: 8 }}>
                          <div style={{ flex:1, height:6, background:'var(--bg-elevated)', borderRadius:3, overflow:'hidden' }}>
                            <div style={{ width:`${report.totalMeals > 0 ? (m.meals/report.totalMeals*100) : 0}%`, height:'100%', background:'var(--accent)', borderRadius:3 }} />
                          </div>
                          <span style={{ fontSize:12, color:'var(--text-muted)', minWidth:36 }}>
                            {report.totalMeals > 0 ? (m.meals/report.totalMeals*100).toFixed(1) : 0}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: '2px solid var(--border)' }}>
                    <td style={{ fontWeight: 800 }}>TOTAL</td>
                    <td style={{ fontWeight: 800 }}>{report.totalMeals}</td>
                    <td style={{ fontWeight: 800 }}>৳{report.totalExpense.toLocaleString()}</td>
                    <td>100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
