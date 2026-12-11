import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function serializeUser(userDoc) {
  return {
    id: userDoc._id.toString(),
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    createdAt: userDoc.createdAt,
  };
}

export function generateAuthToken(userDoc) {
  const secret = process.env.JWT_SECRET || env.jwtSecret;
  if (!secret) {
    throw new AppError('JWT_SECRET is not configured', 500);
  }

  return jwt.sign(
    {
      sub: userDoc._id.toString(),
      role: userDoc.role,
    },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || env.jwtExpiresIn || '1d' }
  );
}

export async function registerUser({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  // Always enforce USER role on public registration
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: 'USER',
  });

  const token = generateAuthToken(user);
  return { user: serializeUser(user), token };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = generateAuthToken(user);
  return { user: serializeUser(user), token };
}
