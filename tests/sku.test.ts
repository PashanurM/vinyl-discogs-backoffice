import { describe, expect, it } from 'vitest';
import { formatSku, nextSkuFromExisting, parseSku } from '../src/services/sku';

describe('SKU generation', () => {
  it('formats a sequential VIN SKU with 6 digits', () => {
    expect(formatSku(1)).toBe('VIN-000001');
    expect(formatSku(12)).toBe('VIN-000012');
    expect(formatSku(999999)).toBe('VIN-999999');
  });

  it('rejects invalid sequences', () => {
    expect(() => formatSku(0)).toThrow();
    expect(() => formatSku(1.5)).toThrow();
    expect(() => formatSku(-4)).toThrow();
  });

  it('parses a valid SKU and rejects malformed values', () => {
    expect(parseSku('VIN-000001')).toBe(1);
    expect(parseSku('VIN-000042')).toBe(42);
    expect(parseSku('vin-000001')).toBeNull();
    expect(parseSku('VIN-1')).toBeNull();
    expect(parseSku('ABC-000001')).toBeNull();
  });

  it('increments from the highest existing SKU', () => {
    expect(nextSkuFromExisting([])).toBe('VIN-000001');
    expect(nextSkuFromExisting(['VIN-000001', 'VIN-000003', 'ignored'])).toBe('VIN-000004');
    expect(nextSkuFromExisting(['VIN-000010'])).toBe('VIN-000011');
  });
});
