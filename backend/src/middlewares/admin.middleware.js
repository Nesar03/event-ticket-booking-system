import { AppError } from '../utils/AppError.js';

export function authorizeAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (req.user.role !== 'ADMIN') {
    return next(new AppError('Admin access required', 403));
  }

  return next();
}
