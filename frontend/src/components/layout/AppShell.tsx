import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileNavigation } from '@/components/layout/MobileNavigation';

export function AppShell() {
  return (
    <div className="app-shell">
      <Sidebar />
      <MobileNavigation />
      <main className="app-content">
        <Outlet />
      </main>
    </div>
  );
}
