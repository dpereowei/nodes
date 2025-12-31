import { Router } from 'express';
import { signupSchema } from '../schemas/signup.schema';
import { validate } from '../middleware/validate';
import { enforceIdempotency } from '../middleware/idempotency';
import { emitWebhook } from '../services/webhook';
import { logger } from '../services/logger';
import { idempotencyStore } from '../services/idempotencyStore';

export const signupRouter = Router();


signupRouter.post(
  "/signup",
  validate(signupSchema),
  async (req, res) => {
    const correlationId = req.headers["x-correlation-id"] as string;
    const key = res.locals.idempotencyKey;
    
    try {
      await emitWebhook("signup", req.body, correlationId);
      
      const response = { status: "ok" };
      idempotencyStore.set(key, {
        status: 200,
        body: response
      });
      
      logger.info({ correlationId, event: "signup", body: req.body });
      res.json(response);
    } catch (err) {
      logger.error({ correlationId, err });
      res.status(502).json({ error: "Webhook delivery failed", correlation_id: correlationId });
    }
  },
  enforceIdempotency
);