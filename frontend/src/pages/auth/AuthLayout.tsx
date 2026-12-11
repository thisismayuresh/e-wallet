import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="auth-page">
      <main className="auth-main">
        <div className="auth-main__mobile-brand">
          <Logo />
        </div>
        {children}
        <p className="auth-main__legal">
          Demo portfolio project. Not a bank or financial service.
        </p>
      </main>
    </div>
  );
}
