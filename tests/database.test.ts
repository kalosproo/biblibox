import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { pgtap } from '@electric-sql/pglite-pgtap';
import { expect, test } from 'vitest';

test('migrations and RLS tests run against an embedded PostgreSQL instance', async () => {
  const db = new PGlite({ extensions: { citext, pgtap } });
  try {
    // Supabase owns these schemas and roles in a real project.
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create schema storage;
      create schema extensions;
      grant usage on schema auth, storage, extensions to anon, authenticated;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
      create table storage.objects (bucket_id text, name text);
      alter table storage.objects enable row level security;
      create function storage.foldername(value text) returns text[] language sql immutable
        as $$ select (string_to_array(value, '/'))[1:cardinality(string_to_array(value, '/')) - 1] $$;
    `);
    const migrations = new URL('../supabase/migrations/', import.meta.url);
    for (const file of (await readdir(migrations)).filter((name) => name.endsWith('.sql')).sort()) {
      await db.exec(await readFile(new URL(file, migrations), 'utf8'));
    }
    const fixtures = new URL('../supabase/tests/', import.meta.url);
    for (const file of (await readdir(fixtures)).filter((name) => name.endsWith('.sql'))) {
      const results = await db.exec(await readFile(new URL(file, fixtures), 'utf8'));
      const tap = results.flatMap((result) => result.rows.flatMap((row) => Object.values(row)))
        .filter((value): value is string => typeof value === 'string');
      const count = Number(tap.find((line) => line.startsWith('1..'))?.slice(3));
      expect(tap.filter((line) => line.startsWith('not ok')), file).toEqual([]);
      expect(tap.filter((line) => line.startsWith('ok '))).toHaveLength(count);
    }
  } finally {
    await db.close();
  }
}, 30000);
