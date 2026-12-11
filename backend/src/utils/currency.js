import { AppError } from './AppError.js';

export function inrToPaise(inrAmount, { allowZero = false } = {}) {
  const num = typeof inrAmount === 'string' && inrAmount.trim() !== '' ? Number(inrAmount) : inrAmount;

  if (typeof num !== 'number' || !Number.isFinite(num)) {
    throw new AppError('Ticket price must be a valid number', 400);
  }

  if (allowZero ? num < 0 : num <= 0) {
    throw new AppError(
      allowZero ? 'Amount cannot be negative' : 'Ticket price must be greater than zero',
      400
    );
  }

  const scaled = num * 100;
  const rounded = Math.round(scaled);
  if (Math.abs(scaled - rounded) > 1e-6) {
    throw new AppError('Monetary amount cannot have more than 2 decimal places', 400);
  }

  return rounded;
}

export function paiseToInr(paise) {
  if (typeof paise !== 'number' || !Number.isFinite(paise)) {
    return 0;
  }
  return Number((paise / 100).toFixed(2));
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
