import { z } from 'zod';

const reserved = new Set('biblibox admin api about login signup settings title u lists stats search home'.split(' '));

export const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/)
  .refine((value) => !reserved.has(value), 'This username is reserved.');

export const profileFields = z.object({
  username,
  display_name: z.string().trim().min(1).max(50),
  bio: z.string().trim().max(280),
  is_public: z.boolean(),
});

export const credentials = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8).max(128),
});

export function redirectPath(value: string | null) {
  return value === '/reset-password?mode=update' ? value : '/home';
}
