import { describe, expect, it } from 'vitest';
import { MOCK_DISCOVERY_RELEASE_ID, MOCK_LISTING_ID } from '../src/services/discogs/fixtures';
import { MockDiscogsConnector } from '../src/services/discogs/mock.connector';
import { createDiscogsConnector, resolveDiscogsMode } from '../src/services/discogs/factory';
import type { SellableUnitSnapshot } from '../src/services/discogs/types';

const completeUnit: SellableUnitSnapshot = {
  documentId: 'unit-1',
  sku: 'VIN-000001',
  price: 29.9,
  currency: 'EUR',
  mediaCondition: 'near_mint',
  sleeveCondition: 'very_good_plus',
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
    discogsReleaseId: MOCK_DISCOVERY_RELEASE_ID,
  },
};

describe('Discogs mock connector', () => {
  const connector = new MockDiscogsConnector();

  it('searches mocked releases without network calls', async () => {
    const results = await connector.searchReleases('Daft Punk');
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((item) => item.id === MOCK_DISCOVERY_RELEASE_ID)).toBe(true);
    expect(results.find((item) => item.id === MOCK_DISCOVERY_RELEASE_ID)?.title).toBe('Discovery');
  });

  it('returns the assignment fixture for release 123456', async () => {
    const release = await connector.getRelease(MOCK_DISCOVERY_RELEASE_ID);
    expect(release).toMatchObject({
      artist: 'Daft Punk',
      title: 'Discovery',
      year: 2001,
      country: 'France',
      format: '2xLP',
      label: 'Virgin',
    });
  });

  it('publishes the first SKU with the expected mock listing id', async () => {
    const listing = await connector.publishListing(completeUnit);
    expect(listing.externalListingId).toBe(MOCK_LISTING_ID);
    expect(listing.externalUrl).toBe('https://www.discogs.com/sell/item/discogs-listing-0001');
    expect(listing.status).toBe('published');
  });

  it('marks a unique copy as sold', async () => {
    const update = await connector.markLocalSoldOrOutOfStock(completeUnit);
    expect(update).toEqual({ status: 'sold', quantity: 0 });
  });
});

describe('Discogs connector factory', () => {
  it('defaults to mock when no token is provided', () => {
    expect(resolveDiscogsMode({})).toBe('mock');
    expect(createDiscogsConnector({}).mode).toBe('mock');
  });

  it('keeps mock mode even if a token is present and mode is forced', () => {
    expect(resolveDiscogsMode({ token: 'abc', mode: 'mock' })).toBe('mock');
  });

  it('uses the real API only when a token is available', () => {
    expect(resolveDiscogsMode({ token: 'abc' })).toBe('api');
    expect(createDiscogsConnector({ token: 'abc' }).mode).toBe('api');
  });
});
