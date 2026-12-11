import { NavLink } from 'react-router-dom';
import {
  ArrowLeftRight,
  BookOpenText,
  Coins,
  LayoutDashboard,
  LogOut,
  ReceiptText,
} from 'lucide-react';
import clsx from 'clsx';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/hooks/useAuth';
import { getInitials } from '@/lib/format';

const navigationItems = [
  {
    label: 'Overview',
    to: '/',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'Send money',
    to: '/transfer',
    icon: ArrowLeftRight,
    end: false,
  },
  {
    label: 'Activity',
    to: '/transactions',
    icon: ReceiptText,
    end: false,
  },
  {
    label: 'Exchange rates',
    to: '/exchange-rates',
    icon: Coins,
    end: false,
  },
];

export function Sidebar() {
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  const displayName = [user.firstName, user.lastName]
    .filter((namePart): namePart is string => Boolean(namePart))
    .join(' ');

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <NavLink to="/" aria-label="e-wallet home">
          <Logo />
        </NavLink>
      </div>

      <nav className="sidebar__nav" aria-label="Main navigation">
        <p className="sidebar__nav-label">Workspace</p>
        {navigationItems.map((navigationItem) => {
          const Icon = navigationItem.icon;

          return (
            <NavLink
              key={navigationItem.to}
              to={navigationItem.to}
              end={navigationItem.end}
              className={({ isActive }) =>
                clsx('sidebar__nav-link', {
                  'sidebar__nav-link--active': isActive,
                })
              }
            >
              <Icon aria-hidden="true" />
              <span>{navigationItem.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar__spacer" />

      <a
        className="sidebar__docs-link"
        href="/api/docs"
        target="_blank"
        rel="noreferrer"
      >
        <BookOpenText aria-hidden="true" />
        <span>
          API documentation
          <small>OpenAPI + Swagger</small>
        </span>
      </a>

      <div className="sidebar__user">
        <span className="avatar" aria-hidden="true">
          {getInitials(user.firstName, user.lastName)}
        </span>
        <div className="sidebar__user-details">
          <strong>{displayName || user.firstName}</strong>
          <span>{user.email}</span>
        </div>
        <button
          type="button"
          className="icon-button icon-button--inverse"
          onClick={logout}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut aria-hidden="true" size={18} />
        </button>
      </div>
    </aside>
  );
}
