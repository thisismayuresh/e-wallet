import { NavLink } from 'react-router-dom';
import {
  ArrowLeftRight,
  Coins,
  LayoutDashboard,
  LogOut,
  ReceiptText,
} from 'lucide-react';
import clsx from 'clsx';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/hooks/useAuth';
import { getInitials } from '@/lib/format';

const mobileNavigationItems = [
  { label: 'Home', to: '/', icon: LayoutDashboard, end: true },
  {
    label: 'Send',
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
    label: 'Rates',
    to: '/exchange-rates',
    icon: Coins,
    end: false,
  },
];

export function MobileNavigation() {
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <>
      <header className="mobile-topbar">
        <NavLink to="/" aria-label="e-wallet home">
          <Logo />
        </NavLink>
        <div className="mobile-topbar__actions">
          <span className="avatar avatar--small" aria-hidden="true">
            {getInitials(user.firstName, user.lastName)}
          </span>
          <button
            type="button"
            className="icon-button"
            onClick={logout}
            aria-label="Sign out"
          >
            <LogOut aria-hidden="true" size={18} />
          </button>
        </div>
      </header>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {mobileNavigationItems.map((navigationItem) => {
          const Icon = navigationItem.icon;

          return (
            <NavLink
              key={navigationItem.to}
              to={navigationItem.to}
              end={navigationItem.end}
              className={({ isActive }) =>
                clsx('bottom-nav__link', {
                  'bottom-nav__link--active': isActive,
                })
              }
            >
              <Icon aria-hidden="true" />
              <span>{navigationItem.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
