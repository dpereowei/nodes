import { z } from 'zod';

export const signupSchema = z.object({
  user_id: z.string().min(1),
  email: z.email(),
  plan: z.enum(["free", "pro", "enterprise"])
});
