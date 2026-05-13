'use client';
import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';

interface Expense {
  _id: string;
  user_id: { _id?: string; name: string; image?: string };
  amount: number;
  description: string;
  expense_date: string;
  receipt_url?: string;
}

export default function ExpensesPage() {
  const { data: session } = useSession();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [form, setForm] = useState({ amount: '', description: '', expense_date: now.toISOString().split('T')[0] });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/expenses?month=${month}&year=${year}`);
    const data = await res.json();
    setExpenses(data.expenses || []);
    setLoading(false);
  }, [month, year]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  const resetForm = () => {
    setEditingExpenseId(null);
    setForm({ amount: '', description: '', expense_date: now.toISOString().split('T')[0] });
    setError('');
  };

  const openAddModal = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditModal = (expense: Expense) => {
    setEditingExpenseId(expense._id);
    setForm({
      amount: String(expense.amount),
      description: expense.description,
      expense_date: new Date(expense.expense_date).toISOString().split('T')[0],
    });
    setError('');
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!form.amount || !form.description) return setError('All fields required');
    setSubmitting(true); setError('');
    try {
      const isEditing = Boolean(editingExpenseId);
      const res = await fetch('/api/expenses', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEditing ? { expense_id: editingExpenseId } : {}),
          amount: Number(form.amount),
          description: form.description,
          expense_date: form.expense_date,
        }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      setShowForm(false);
      resetForm();
      fetchExpenses();
    } catch (e: any) { setError(e.message); }
    finally { setSubmitting(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1>💰 Expenses</h1>
            <p>Track bazar spending and shared costs.</p>
            <p className="expenses-note-text">
              You can edit only your own expense entries.
            </p>
          </div>
          <button className="btn btn-primary" onClick={openAddModal} id="add-expense-btn">+ Add Expense</button>
        </div>
      </div>

      {/* Month nav */}
      <div className="flex items-center gap-3" style={{ marginBottom: 20 }}>
        <button className="btn btn-outline btn-sm" onClick={() => { if(month===1){setMonth(12);setYear(y=>y-1);}else setMonth(m=>m-1); }}>←</button>
        <span style={{ fontWeight: 700, fontSize: 16 }}>{monthNames[month-1]} {year}</span>
        <button className="btn btn-outline btn-sm" onClick={() => { if(month===12){setMonth(1);setYear(y=>y+1);}else setMonth(m=>m+1); }}>→</button>
      </div>

      {/* Total */}
      <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg, var(--accent-subtle), var(--bg-card))' }}>
        <div className="expenses-total-label">Total Expenses</div>
        <div style={{ fontSize: 36, fontWeight: 800, marginTop: 6 }}>৳{total.toLocaleString()}</div>
        <div className="expenses-total-subtext">{expenses.length} entries · {monthNames[month-1]} {year}</div>
      </div>

      {/* Add form modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); resetForm(); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editingExpenseId ? 'Edit Expense' : 'Add Expense'}</div>
            <div className="modal-sub">{editingExpenseId ? 'Update your bazar expense details' : 'Log a bazar or mess expense'}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Amount (৳)</label>
                <input className="form-input" type="number" placeholder="0.00" value={form.amount} onChange={e => setForm(f=>({...f,amount:e.target.value}))} id="expense-amount" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" placeholder="e.g. Rice, vegetables, oil…" value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))} id="expense-desc" />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input className="form-input" type="date" value={form.expense_date} onChange={e => setForm(f=>({...f,expense_date:e.target.value}))} id="expense-date" />
              </div>
              {error && <div className="alert alert-error">{error}</div>}
              <div className="flex gap-3">
                <button className="btn btn-outline w-full" onClick={() => { setShowForm(false); resetForm(); }}>Cancel</button>
                <button className="btn btn-primary w-full" onClick={handleSubmit} disabled={submitting} id="submit-expense-btn">
                  {submitting ? <div className="spinner"/> : editingExpenseId ? 'Update Expense' : 'Save Expense'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expense list */}
      <div className="card">
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 60 }} />)}
          </div>
        ) : expenses.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💰</div>
            <h3>No expenses yet</h3>
            <p>Add your first expense for {monthNames[month-1]} {year}</p>
          </div>
        ) : (
          expenses.map(expense => (
            <div key={expense._id} className="expense-item">
              {expense.user_id?.image
                ? <img src={expense.user_id.image} alt="" className="avatar" style={{ width: 40, height: 40 }} />
                : <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--accent-subtle)', display:'flex',alignItems:'center',justifyContent:'center',fontSize:16 }}>👤</div>
              }
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{expense.description}</div>
                <div className="expenses-item-meta">
                  {expense.user_id?.name} · {new Date(expense.expense_date).toLocaleDateString('en-BD')}
                </div>
              </div>
              {expense.user_id?._id === session?.user?.id && (
                <button className="btn btn-ghost btn-sm" onClick={() => openEditModal(expense)}>
                  Edit
                </button>
              )}
              {expense.receipt_url && (
                <a href={expense.receipt_url} target="_blank" rel="noreferrer">
                  <img src={expense.receipt_url} alt="receipt" className="expense-receipt-thumb" />
                </a>
              )}
              <div className="expense-amount">৳{expense.amount.toLocaleString()}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
