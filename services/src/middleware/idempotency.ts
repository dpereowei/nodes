import { Request, Response, NextFunction } from "express";
import { idempotencyStore } from "../services/idempotencyStore";

export function enforceIdempotency(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const key = req.header("Idempotency-Key");

  if (!key) {
    return res
      .status(400)
      .json({ error: "Idempotency-Key header is required" });
  }

  const cached = idempotencyStore.get(key);
  if (cached) {
    return res.status(cached.status).json(cached.body);
  }

  res.locals.IdempotencyKey = key;
  next();
}
