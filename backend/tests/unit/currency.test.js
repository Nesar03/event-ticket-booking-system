import { describe, expect, it } from 'vitest';
import { inrToPaise, paiseToInr } from '../../src/utils/currency.js';

describe('Currency utilities (TDD)', () => {
  it('converts integer and decimal INR amounts to exact integer paise', () => {
    expect(inrToPaise(499)).toBe(49900);
    expect(inrToPaise(499.99)).toBe(49999);
    expect(inrToPaise(19.99)).toBe(1999);
    expect(inrToPaise(0.5)).toBe(50);
  });

  it('converts integer paise back to INR', () => {
    expect(paiseToInr(49900)).toBe(499);
    expect(paiseToInr(49999)).toBe(499.99);
    expect(paiseToInr(50)).toBe(0.5);
  });

  it('rejects negative, NaN, or >2 decimal place INR amounts', () => {
    expect(() => inrToPaise(-10)).toThrow();
    expect(() => inrToPaise(Number.NaN)).toThrow();
    expect(() => inrToPaise(10.123)).toThrow();
  });
});
