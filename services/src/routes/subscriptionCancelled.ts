import { Router } from 'express';
import { enforceIdempotency } from '../middleware/idempotency';
import { validate } from '../middleware/validate';
import { subscriptionCancelledSchema } from '../schemas/subscriptionCancelled.schema';
import { emitWebhook } from '../services/webhook';
import { idempotencyStore } from '../services/idempotencyStore';
import { logger } from '../services/logger';
export const subscriptionCancelledRouter = Router();

subscriptionCancelledRouter.post(
  '/subscription_cancelled',
  enforceIdempotency,
  validate(subscriptionCancelledSchema),
  async (req, res) => {
    const correlationId = req.headers['x-correlation-id'] as string;
    const key = res.locals.idempotencyKey;
    
    try {
      await emitWebhook("subscription_cancelled", req.body, correlationId);
      const response = { status: 'success' };
      
      idempotencyStore.set(key, {
        status: 200,
        body: response
      });
      
      logger.info({
        correlationId,
        event: 'subscription_cancelled',
        data: req.body
      });
      
      res.json(response);
    }catch (err) {
      logger.error({
        correlationId,
        err
      });
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
);
