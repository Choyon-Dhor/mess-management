'use client';
import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';

interface Comment { _id: string; user_id: { name: string; image?: string }; text: string; created_at: string; }
interface Announcement { _id: string; author_id: { name: string; image?: string }; title: string; body: string; comments: Comment[]; created_at: string; }

export default function FeedPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'admin';
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', body: '' });
  const [submitting, setSubmitting] = useState(false);
  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/announcements?page=1&limit=20');
    const data = await res.json();
    setAnnouncements(data.announcements || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchFeed(); }, [fetchFeed]);

  const handlePost = async () => {
    if (!form.title || !form.body) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) { setShowForm(false); setForm({ title: '', body: '' }); fetchFeed(); }
    } finally { setSubmitting(false); }
  };

  const handleComment = async (announcementId: string) => {
    const text = commentText[announcementId]?.trim();
    if (!text) return;
    const res = await fetch(`/api/announcements/${announcementId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      setCommentText(c => ({ ...c, [announcementId]: '' }));
      fetchFeed();
    }
  };

  const toggleComments = (id: string) => {
    setExpandedComments(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1>📢 Announcements Feed</h1>
            <p>Mess updates, notices, and member discussions.</p>
          </div>
          {isAdmin && (
            <button className="btn btn-primary" onClick={() => setShowForm(true)} id="post-announcement-btn">+ Post</button>
          )}
        </div>
      </div>

      {/* Post modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">New Announcement</div>
            <div className="modal-sub">Only admins can post announcements</div>
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" placeholder="Announcement title…" value={form.title} onChange={e => setForm(f=>({...f,title:e.target.value}))} id="announcement-title" />
              </div>
              <div className="form-group">
                <label className="form-label">Body</label>
                <textarea className="form-input" rows={4} placeholder="Write your announcement…" value={form.body} onChange={e => setForm(f=>({...f,body:e.target.value}))} style={{ resize:'vertical' }} id="announcement-body" />
              </div>
              <div className="flex gap-3">
                <button className="btn btn-outline w-full" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-primary w-full" onClick={handlePost} disabled={submitting} id="submit-announcement-btn">
                  {submitting ? <div className="spinner"/> : 'Post'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Feed */}
      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        {loading ? (
          [1,2,3].map(i => <div key={i} className="skeleton" style={{height:120,borderRadius:12}}/>)
        ) : announcements.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📢</div>
            <h3>No announcements yet</h3>
            <p>{isAdmin ? 'Post the first announcement to your mess.' : 'The admin hasn\'t posted anything yet.'}</p>
          </div>
        ) : (
          announcements.map(a => (
            <div key={a._id} className="announcement-card">
              <div className="flex items-center gap-3" style={{ marginBottom: 10 }}>
                {a.author_id?.image
                  ? <img src={a.author_id.image} alt="" className="avatar" style={{width:36,height:36}}/>
                  : <div style={{width:36,height:36,borderRadius:'50%',background:'var(--accent-subtle)',display:'flex',alignItems:'center',justifyContent:'center'}}>👤</div>
                }
                <div>
                  <div style={{fontWeight:700,fontSize:13}}>{a.author_id?.name}</div>
                  <div style={{fontSize:11,color:'var(--text-muted)'}}>{new Date(a.created_at).toLocaleDateString('en-BD', {day:'numeric',month:'short',year:'numeric'})}</div>
                </div>
                <span className="badge badge-accent" style={{marginLeft:'auto'}}>Admin</span>
              </div>
              <div className="announcement-title">{a.title}</div>
              <div className="announcement-body">{a.body}</div>

              <button
                className="btn btn-ghost btn-sm"
                onClick={() => toggleComments(a._id)}
                style={{ marginTop: 12, color:'var(--text-muted)' }}
              >
                💬 {a.comments.length} comment{a.comments.length !== 1 ? 's' : ''}
                {expandedComments.has(a._id) ? ' ▲' : ' ▼'}
              </button>

              {expandedComments.has(a._id) && (
                <div className="comment-thread">
                  {a.comments.map(c => (
                    <div key={c._id} className="comment">
                      {c.user_id?.image
                        ? <img src={c.user_id.image} alt="" className="avatar" style={{width:28,height:28}}/>
                        : <div style={{width:28,height:28,borderRadius:'50%',background:'var(--bg-elevated)',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12}}>👤</div>
                      }
                      <div className="comment-body">
                        <div className="comment-author">{c.user_id?.name}</div>
                        <div className="comment-text">{c.text}</div>
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-2" style={{ marginTop: 4 }}>
                    <input
                      className="form-input"
                      style={{ flex:1, padding:'8px 12px', fontSize:13 }}
                      placeholder="Add a comment…"
                      value={commentText[a._id] || ''}
                      onChange={e => setCommentText(c=>({...c,[a._id]:e.target.value}))}
                      onKeyDown={e => e.key==='Enter' && handleComment(a._id)}
                      id={`comment-input-${a._id}`}
                    />
                    <button className="btn btn-primary btn-sm" onClick={() => handleComment(a._id)}>Post</button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
