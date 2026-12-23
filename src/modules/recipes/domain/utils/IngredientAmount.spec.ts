import { describe, expect, it } from 'vitest';
import {
  formatIngredientAmount,
  parseIngredientAmount,
  parseIngredientAmountOrThrow,
} from './IngredientAmount.js';
import { InvalidRecipeDataException } from '../exceptions/recipe/InvalidRecipeDataException.js';

describe('IngredientAmount kitchen fraction utility', () => {
  it('parses integers, decimals (dot/comma), fractions, mixed numbers, and unicode fractions', () => {
    expect(parseIngredientAmount(100)).toBe(100);
    expect(parseIngredientAmount('100')).toBe(100);
    expect(parseIngredientAmount('0.5')).toBe(0.5);
    expect(parseIngredientAmount('0,25')).toBe(0.25);
    expect(parseIngredientAmount('1/4')).toBe(0.25);
    expect(parseIngredientAmount('2/3')).toBe(0.6667);
    expect(parseIngredientAmount('1/3')).toBe(0.3333);
    expect(parseIngredientAmount('3 / 4')).toBe(0.75);
    expect(parseIngredientAmount('1 1/2')).toBe(1.5);
    expect(parseIngredientAmount('2 2/3')).toBe(2.6667);
    expect(parseIngredientAmount('1½')).toBe(1.5);
    expect(parseIngredientAmount('0')).toBe(0);
  });

  it('rejects invalid fractions, zero denominators, negative numbers, and non-numeric strings', () => {
    expect(parseIngredientAmount('')).toBeNull();
    expect(parseIngredientAmount('   ')).toBeNull();
    expect(parseIngredientAmount('1/0')).toBeNull();
    expect(parseIngredientAmount('2 1/0')).toBeNull();
    expect(parseIngredientAmount('-1/4')).toBeNull();
    expect(parseIngredientAmount(-2)).toBeNull();
    expect(parseIngredientAmount('abc')).toBeNull();
    expect(parseIngredientAmount('1/2/3')).toBeNull();

    expect(() => parseIngredientAmountOrThrow('1/0')).toThrow(InvalidRecipeDataException);
  });

  it('formats common kitchen fractions cleanly and preserves non-kitchen decimals', () => {
    expect(formatIngredientAmount(0.25)).toBe('1/4');
    expect(formatIngredientAmount(0.5)).toBe('1/2');
    expect(formatIngredientAmount(0.75)).toBe('3/4');
    expect(formatIngredientAmount(0.3333)).toBe('1/3');
    expect(formatIngredientAmount(0.6667)).toBe('2/3');
    expect(formatIngredientAmount(1.5)).toBe('1 1/2');
    expect(formatIngredientAmount(2.25)).toBe('2 1/4');
    expect(formatIngredientAmount(0.125)).toBe('1/8');
    expect(formatIngredientAmount(100)).toBe('100');
    expect(formatIngredientAmount(0.2)).toBe('0.2');
    expect(formatIngredientAmount(1.2)).toBe('1.2');
  });
});
