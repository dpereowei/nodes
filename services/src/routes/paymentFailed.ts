import { Router } from 'express';
import { enforceIdempotency } from '../middleware/idempotency';
import { validate } from '../middleware/validate';
import { paymentFailedSchema } from '../schemas/paymentFailed.schema';
import { emitWebhook } from '../services/webhook';
import { idempotencyStore } from '../services/idempotencyStore';
import { logger } from '../services/logger';

export const paymentFailedRouter = Router();

paymentFailedRouter.post('/payment_failed',
  enforceIdempotency,
  validate(paymentFailedSchema),
  async (req, res) => {
    const correlationId = req.headers['x-correlation-id'] as string;
    const key = res.locals.idempotencyKey;
    
    try {
      await emitWebhook("payment_failed", req.body, correlationId);
      const response = { status: 'success' };
      
      idempotencyStore.set(key, {
        status: 200,
        body: response
      });
      
      logger.info({ correlationId, event: "payment_failed", data: req.body });
      
      res.json(response);
    }catch (err) {
      logger.error({ correlationId, err });
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
);
