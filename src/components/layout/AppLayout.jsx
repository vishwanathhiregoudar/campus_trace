import { Outlet } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

export function AppLayout() {
  const { user, isSuspended } = useAuth();
  const { dataError } = useData();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {isSuspended && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">
                Your CampusTrace account is currently suspended.
              </p>
              <p className="mt-0.5 text-xs text-rose-700">
                Suspended accounts cannot submit new lost/found reports,
                ownership claims, or flags.
                {user?.suspendedReason
                  ? ` Reason: ${user.suspendedReason}`
                  : ''}
              </p>
            </div>
          </div>
        )}

        {dataError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
          >
            {dataError}
          </div>
        )}

        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
