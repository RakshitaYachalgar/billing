import { NextFunction, Request, Response } from 'express';
import { decodeToken } from './auth.service';

type AuthenticatedRequest = Request & {
  authUser?: { userId: string; email: string; role: string };
};

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Authorization token missing' });
  }

  try {
    const payload = decodeToken(token);
    (req as AuthenticatedRequest).authUser = payload;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
