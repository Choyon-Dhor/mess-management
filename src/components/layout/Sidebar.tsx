'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

const navItems = [
  { href: '/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/meals', icon: '🍽️', label: 'Meals' },
  { href: '/expenses', icon: '💰', label: 'Expenses' },
  { href: '/report', icon: '📈', label: 'Report' },
  { href: '/feed', icon: '📢', label: 'Feed' },
  { href: '/settings', icon: '⚙️', label: 'Settings' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h1>🍛 MessMate</h1>
        <span>Mess Management</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item ${pathname === item.href ? 'active' : ''}`}
            id={`nav-${item.label.toLowerCase()}`}
          >
            <span style={{ fontSize: 18 }}>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        {session?.user?.image && (
          <img src={session.user.image} alt={session.user.name ?? ''} className="avatar" style={{ width: 32, height: 32 }} />
        )}
        <div className="user-info">
          <div className="user-name">{session?.user?.name ?? 'User'}</div>
          <div className="user-role">{session?.user?.role ?? 'member'}</div>
        </div>
        <button
          className="btn-ghost"
          onClick={() => signOut({ callbackUrl: '/login' })}
          title="Sign out"
          id="signout-btn"
          style={{ padding: '6px', fontSize: 16 }}
        >
          🚪
        </button>
      </div>
    </aside>
  );
}
