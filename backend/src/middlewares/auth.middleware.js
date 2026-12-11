import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication token is required', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is required', 401);
  }

  const secret = process.env.JWT_SECRET || env.jwtSecret;
  if (!secret) {
    throw new AppError('JWT_SECRET is not configured', 500);
  }

  let payload;
  try {
    payload = jwt.verify(token, secret);
  } catch {
    throw new AppError('Invalid or expired authentication token', 401);
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError('User associated with token no longer exists', 401);
  }

  req.user = user;
  next();
});
