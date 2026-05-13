'use client';
import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';

interface Member { _id: string; user_id: { _id: string; name: string; email: string; image?: string }; role: 'admin' | 'member'; joined_at: string; }
interface MessInfo { _id: string; name: string; invite_code: string; admin_id: string; }

export default function SettingsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'admin';
  const [members, setMembers] = useState<Member[]>([]);
  const [messInfo, setMessInfo] = useState<MessInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [selectedNewAdmin, setSelectedNewAdmin] = useState('');
  const [transferring, setTransferring] = useState(false);
  const [now] = useState(new Date());
  const [assignMonth, setAssignMonth] = useState(now.getMonth() + 1);
  const [assignYear, setAssignYear] = useState(now.getFullYear());
  const [generating, setGenerating] = useState(false);
  const [genMsg, setGenMsg] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [membRes, messRes] = await Promise.all([
      fetch('/api/mess'),
      fetch('/api/mess'),
    ]);
    const membData = await membRes.json();
    setMembers(membData.members || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const copyInviteCode = () => {
    const code = members[0] ? '(check your mess admin)' : '';
    navigator.clipboard.writeText(window.location.origin + '/onboarding');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTransfer = async () => {
    if (!selectedNewAdmin) return;
    setTransferring(true);
    const res = await fetch('/api/mess/leave', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ new_admin_id: selectedNewAdmin }),
    });
    if (res.ok) { setShowTransfer(false); fetchData(); }
    setTransferring(false);
  };

  const handleGenerateAssignments = async () => {
    setGenerating(true); setGenMsg('');
    const res = await fetch('/api/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ month: assignMonth, year: assignYear }),
    });
    if (res.ok) setGenMsg(`✅ Assignments generated for ${assignMonth}/${assignYear}`);
    else setGenMsg('❌ Failed to generate');
    setGenerating(false);
  };

  const otherMembers = members.filter(m => m.user_id?._id !== session?.user?.id);

  return (
    <div>
      <div className="page-header">
        <h1>⚙️ Settings</h1>
        <p>Manage your mess, members, and assignments.</p>
      </div>

      {/* Invite Code */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>🔗 Invite Link</h2>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>Share your invite code so others can join your mess.</p>
        <div className="invite-code">
          <code id="invite-code-display">Share via onboarding page</code>
          <button className="btn btn-outline btn-sm" onClick={copyInviteCode} id="copy-invite-btn">
            {copied ? '✅ Copied!' : '📋 Copy Link'}
          </button>
        </div>
      </div>

      {/* Members List */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>👥 Members</h2>
        {loading ? (
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {[1,2,3].map(i=><div key={i} className="skeleton" style={{height:52}}/>)}
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
            {members.map(m => (
              <div key={m._id} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 0', borderBottom:'1px solid var(--border-subtle)' }}>
                {m.user_id?.image
                  ? <img src={m.user_id.image} alt="" className="avatar" style={{width:40,height:40}}/>
                  : <div style={{width:40,height:40,borderRadius:'50%',background:'var(--accent-subtle)',display:'flex',alignItems:'center',justifyContent:'center'}}>👤</div>
                }
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:600, fontSize:14 }}>{m.user_id?.name}</div>
                  <div style={{ fontSize:12, color:'var(--text-muted)' }}>{m.user_id?.email}</div>
                </div>
                <span className={`badge ${m.role === 'admin' ? 'badge-accent' : 'badge-blue'}`}>{m.role}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Admin Zone */}
      {isAdmin && (
        <>
          {/* Generate Assignments */}
          <div className="card" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>🛒 Generate Bazar Assignments</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>Shuffles members into bazar duty blocks for the selected month.</p>
            <div className="flex gap-3 items-center" style={{ flexWrap:'wrap' }}>
              <select className="form-input" style={{ width:'auto', padding:'8px 12px' }} value={assignMonth} onChange={e=>setAssignMonth(Number(e.target.value))} id="assign-month">
                {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m,i) => (
                  <option key={i} value={i+1}>{m}</option>
                ))}
              </select>
              <input className="form-input" type="number" style={{ width:90, padding:'8px 12px' }} value={assignYear} onChange={e=>setAssignYear(Number(e.target.value))} id="assign-year" />
              <button className="btn btn-primary" onClick={handleGenerateAssignments} disabled={generating} id="generate-assignments-btn">
                {generating ? <div className="spinner"/> : '🔀 Generate'}
              </button>
            </div>
            {genMsg && <div className={`alert ${genMsg.startsWith('✅') ? 'alert-success' : 'alert-error'}`} style={{ marginTop:12 }}>{genMsg}</div>}
          </div>

          {/* Transfer Admin */}
          <div className="card" style={{ marginBottom: 20, borderColor: 'var(--yellow)', background: 'var(--yellow-subtle)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>🔑 Transfer Admin Role</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>You must transfer admin before leaving the mess.</p>
            {!showTransfer ? (
              <button className="btn btn-outline" onClick={() => setShowTransfer(true)} id="transfer-admin-btn">Transfer Admin</button>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                <select className="form-input" value={selectedNewAdmin} onChange={e=>setSelectedNewAdmin(e.target.value)} id="new-admin-select">
                  <option value="">Select new admin…</option>
                  {otherMembers.map(m => (
                    <option key={m._id} value={m.user_id?._id}>{m.user_id?.name}</option>
                  ))}
                </select>
                <div className="flex gap-3">
                  <button className="btn btn-outline" onClick={() => setShowTransfer(false)}>Cancel</button>
                  <button className="btn btn-danger" onClick={handleTransfer} disabled={!selectedNewAdmin || transferring} id="confirm-transfer-btn">
                    {transferring ? <div className="spinner"/> : 'Confirm Transfer'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Danger Zone */}
      <div className="card" style={{ borderColor: 'var(--red)', background: 'var(--red-subtle)' }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6, color: 'var(--red)' }}>⚠️ Danger Zone</h2>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
          {isAdmin ? 'Transfer admin role first, then you can leave the mess.' : 'Leave this mess. You can rejoin later with an invite code.'}
        </p>
        <button
          className="btn btn-danger"
          id="leave-mess-btn"
          onClick={async () => {
            if (!confirm('Are you sure you want to leave this mess?')) return;
            const res = await fetch('/api/mess/leave', { method: 'DELETE' });
            if (res.ok) window.location.href = '/onboarding';
            else { const d = await res.json(); alert(d.error); }
          }}
        >
          🚪 Leave Mess
        </button>
      </div>
    </div>
  );
}
