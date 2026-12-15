import { z } from 'zod';

export const emailConfirmation = z.object({
  token_hash: z.string().min(20).max(1024).regex(/^[a-z0-9_-]+$/i),
  type: z.enum(['email', 'signup', 'recovery', 'magiclink']),
});
