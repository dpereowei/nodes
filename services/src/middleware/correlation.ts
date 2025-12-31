import { v4 as uuidv4 } from "uuid";
import { Request, Response, NextFunction } from "express";

export function correlationId(req: Request, res: Response, next: NextFunction) {
  const cid = uuidv4();
  req.headers["x-correlation-id"] = cid;
  res.setHeader("X-Correlation-Id", cid);
  next();
}