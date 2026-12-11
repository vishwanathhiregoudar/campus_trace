import { Compass, Database, KeyRound, ShieldAlert } from 'lucide-react';
import { Card } from './Card';

export function SupabaseSetupNotice() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white">
            <Compass className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">CampusTrace</h1>
            <p className="text-xs text-slate-500">
              Supabase Backend Setup Required
            </p>
          </div>
        </div>

        <Card className="border-amber-200 bg-white">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Supabase Credentials Not Configured
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                CampusTrace requires a live Supabase project for authentication,
                PostgreSQL database queries, Row Level Security, and Storage
                uploads. No local dummy data is used.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5 text-sm text-slate-700">
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" />
              <div>
                <p className="font-semibold text-slate-900">
                  1. Create a <code>.env</code> file from <code>.env.example</code>
                </p>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
{`VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key`}
                </pre>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" />
              <div>
                <p className="font-semibold text-slate-900">
                  2. Run the SQL migrations in Supabase
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-slate-600">
                  <li>
                    <code>supabase/migrations/202612110001_initial_schema.sql</code>
                  </li>
                  <li>
                    <code>supabase/migrations/202612110002_rls_and_storage.sql</code>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
