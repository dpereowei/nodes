import express from 'express';
import { correlationId } from './middleware/correlation';
import { signupRouter } from './routes/signup';
import { paymentFailedRouter } from './routes/paymentFailed';
import { subscriptionCancelledRouter } from './routes/subscriptionCancelled';

export const app = express();

app.use(express.json());
app.use(correlationId);
app.use(signupRouter);
app.use(paymentFailedRouter);
app.use(subscriptionCancelledRouter);
