import { describe, expect, it } from 'vitest';
import { validateListingPayload } from '../src/services/discogs/completeness';
import type { SellableUnitSnapshot } from '../src/services/discogs/types';

function buildUnit(overrides: Partial<SellableUnitSnapshot> = {}): SellableUnitSnapshot {
  return {
    documentId: 'unit-1',
    sku: 'VIN-000001',
    price: 35,
    currency: 'EUR',
    mediaCondition: 'near_mint',
    sleeveCondition: 'very_good_plus',
    sellerComment: 'Clean copy',
    status: 'available',
    quantity: 1,
    tenant: {
      documentId: 'tenant-1',
      name: 'Demo Records',
      slug: 'demo-records',
      status: 'active',
    },
    product: {
      documentId: 'product-1',
      productType: 'vinyl',
      title: 'Discovery',
      artist: 'Daft Punk',
      label: 'Virgin',
      year: 2001,
      country: 'France',
      format: '2xLP',
      discogsReleaseId: '123456',
    },
    ...overrides,
  };
}

describe('Discogs completeness validation', () => {
  it('accepts a complete vinyl unit', () => {
    const result = validateListingPayload(buildUnit());
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('requires a Discogs release id', () => {
    const result = validateListingPayload(
      buildUnit({
        product: {
          ...buildUnit().product,
          discogsReleaseId: null,
        },
      })
    );

    expect(result.valid).toBe(false);
    expect(result.errors.map((item) => item.field)).toContain('product.discogsReleaseId');
  });

  it('rejects a non-available unit and a zero price', () => {
    const sold = validateListingPayload(buildUnit({ status: 'sold' }));
    const free = validateListingPayload(buildUnit({ price: 0 }));

    expect(sold.valid).toBe(false);
    expect(free.valid).toBe(false);
    expect(sold.errors.map((item) => item.field)).toContain('status');
    expect(free.errors.map((item) => item.field)).toContain('price');
  });

  it('blocks inactive tenants', () => {
    const result = validateListingPayload(
      buildUnit({
        tenant: {
          documentId: 'tenant-1',
          name: 'Demo Records',
          slug: 'demo-records',
          status: 'inactive',
        },
      })
    );

    expect(result.valid).toBe(false);
    expect(result.errors[0].field).toBe('tenant.status');
  });

  it('emits warnings for missing catalog metadata without blocking', () => {
    const result = validateListingPayload(
      buildUnit({
        product: {
          ...buildUnit().product,
          year: null,
          label: null,
          format: null,
        },
      })
    );

    expect(result.valid).toBe(true);
    expect(result.warnings.map((item) => item.field)).toEqual([
      'product.year',
      'product.label',
      'product.format',
    ]);
  });
});
