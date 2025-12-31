import { z } from 'zod';

export const subscriptionCancelledSchema = z.object({
  user_id: z.string(),
  cancelled_at: z.iso.datetime(),
});
