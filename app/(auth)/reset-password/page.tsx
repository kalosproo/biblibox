import { AuthForm } from '@/components/auth-form';
import { requireUser } from '@/lib/supabase/server';

export default async function Page({ searchParams }: { searchParams: Promise<{ notice?: string; mode?: string }> }) {
  const params = await searchParams;
  const mode = params.mode === 'update' ? 'update' : 'recover';
  if (mode === 'update') await requireUser();
  return <AuthForm mode={mode} notice={params.notice} />;
}
