import { z } from 'zod';

export const paymentFailedSchema = z.object({
  user_id: z.string().min(1),
  reason: z.string(),
  invoice_id: z.string()
});
