import Link from 'next/link';
import { ListForm } from '@/components/list-controls';
import { requireProfile } from '@/lib/supabase/server';

export const metadata = { title: 'Shelves', robots: { index: false } };

export default async function Lists() {
  const { db, userId } = await requireProfile();
  const { data, error } = await db.from('lists').select('id,name,description,is_public').eq('user_id', userId).order('created_at');
  if (error) throw new Error('Could not load shelves.');
  return <section className="container-width page-stack"><h1>Shelves</h1>
    {!data.length && <p>You haven’t created a shelf yet.</p>}
    <ul className="compact-list shelf-index">{data.map((list) => <li key={list.id}>
      <Link href={`/lists/${list.id}`}>{list.name}</Link><span>{list.description}</span><span>{list.is_public ? 'Public' : 'Private'}</span>
    </li>)}</ul>
    <details><summary>Create a shelf</summary><ListForm /></details>
  </section>;
}
