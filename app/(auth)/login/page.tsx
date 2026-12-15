import { AuthForm } from '@/components/auth-form';

export default async function Page({ searchParams }: { searchParams: Promise<{ notice?: string; mode?: string }> }) {
  const params = await searchParams;
  return <AuthForm mode={'login'} notice={params.notice} />;
}
