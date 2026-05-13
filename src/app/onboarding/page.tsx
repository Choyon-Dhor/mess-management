'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { useSession } from 'next-auth/react';

export default function OnboardingPage() {
  const { update } = useSession();
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [messName, setMessName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleCreate = async () => {
    if (!messName.trim()) return setError('Please enter a mess name');
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/mess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: messName }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      
      // No need for update() anymore as our JWT callback now auto-syncs if messId is missing
      // Hard reload to ensure the middleware sees the updated database state
      window.location.href = '/dashboard';
    } catch (e: any) { 
      setError(e.message); 
      setLoading(false); 
    }
  };

  const handleJoin = async () => {
    if (inviteCode.length !== 16) return setError('Invite code must be 16 characters');
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/mess/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invite_code: inviteCode }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      
      window.location.href = '/dashboard';
    } catch (e: any) { 
      setError(e.message); 
      setLoading(false); 
    }
  };

  return (
    <div className="onboarding-page">
      <div className="onboarding-card">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>🍛</div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Welcome to <span className="gradient-text">MessMate</span></h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 6 }}>
            Create a new mess or join an existing one with an invite code.
          </p>
        </div>

        <div className="tab-group">
          <button className={`tab-btn ${tab === 'create' ? 'active' : ''}`} onClick={() => { setTab('create'); setError(''); }}>
            🏠 Create Mess
          </button>
          <button className={`tab-btn ${tab === 'join' ? 'active' : ''}`} onClick={() => { setTab('join'); setError(''); }}>
            🔗 Join Mess
          </button>
        </div>

        {tab === 'create' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Mess Name</label>
              <input
                className="form-input"
                placeholder="e.g. Subarna Villa Mess"
                value={messName}
                onChange={e => setMessName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                id="mess-name-input"
              />
            </div>
            {error && <div className="alert alert-error">{error}</div>}
            <button className="btn btn-primary w-full" onClick={handleCreate} disabled={loading} id="create-mess-btn">
              {loading ? <><div className="spinner" /> Creating…</> : '🚀 Create Mess'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Invite Code</label>
              <input
                className="form-input"
                placeholder="16-character code"
                value={inviteCode}
                onChange={e => setInviteCode(e.target.value.toLowerCase())}
                maxLength={16}
                style={{ fontFamily: 'monospace', letterSpacing: '0.1em' }}
                id="invite-code-input"
              />
            </div>
            {error && <div className="alert alert-error">{error}</div>}
            <button className="btn btn-primary w-full" onClick={handleJoin} disabled={loading} id="join-mess-btn">
              {loading ? <><div className="spinner" /> Joining…</> : '🔗 Join Mess'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
