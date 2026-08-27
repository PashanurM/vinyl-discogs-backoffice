import { AppError } from '../errors';
import { validateListingPayload } from './completeness';
import { MOCK_LISTING_ID, MOCK_LISTING_URL, MOCK_RELEASES } from './fixtures';
import { parseSku } from '../sku';
import type {
  CompletenessResult,
  DiscogsConnector,
  DiscogsRelease,
  DiscogsReleaseSummary,
  LocalStockUpdate,
  PublishedListing,
  SellableUnitSnapshot,
} from './types';

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function matchesQuery(release: DiscogsRelease, query: string): boolean {
  const haystack = [
    release.artist,
    release.title,
    release.label,
    release.id,
    `${release.artist} ${release.title}`,
  ]
    .filter(Boolean)
    .map((value) => normalize(String(value)));

  const needle = normalize(query);
  return haystack.some((value) => value.includes(needle));
}

function toSummary(release: DiscogsRelease): DiscogsReleaseSummary {
  const { description, tracklist, ...summary } = release;
  return summary;
}

export class MockDiscogsConnector implements DiscogsConnector {
  readonly mode = 'mock' as const;

  async searchReleases(query: string): Promise<DiscogsReleaseSummary[]> {
    if (!query.trim()) {
      return MOCK_RELEASES.map(toSummary);
    }

    return MOCK_RELEASES.filter((release) => matchesQuery(release, query)).map(toSummary);
  }

  async getRelease(releaseId: string): Promise<DiscogsRelease> {
    const release = MOCK_RELEASES.find((item) => item.id === String(releaseId));
    if (!release) {
      throw new AppError(`Mock Discogs release not found: ${releaseId}`, 404, 'DISCOGS_RELEASE_NOT_FOUND');
    }

    return { ...release };
  }

  validateListingPayload(unit: SellableUnitSnapshot): CompletenessResult {
    return validateListingPayload(unit);
  }

  async publishListing(unit: SellableUnitSnapshot): Promise<PublishedListing> {
    const completeness = this.validateListingPayload(unit);
    if (!completeness.valid) {
      throw new AppError('Cannot publish an incomplete Discogs listing', 422, 'INCOMPLETE_LISTING', {
        errors: completeness.errors,
      });
    }

    const sequence = parseSku(unit.sku) ?? 1;
    const padded = String(sequence).padStart(4, '0');
    const externalListingId = sequence === 1 ? MOCK_LISTING_ID : `discogs-listing-${padded}`;

    return {
      externalListingId,
      externalUrl: sequence === 1 ? MOCK_LISTING_URL : `https://www.discogs.com/sell/item/${externalListingId}`,
      publishedPrice: unit.price,
      currency: unit.currency,
      status: 'published',
    };
  }

  async markLocalSoldOrOutOfStock(unit: SellableUnitSnapshot): Promise<LocalStockUpdate> {
    if (unit.status === 'sold' || unit.status === 'out_of_stock') {
      throw new AppError(`Unit ${unit.sku} is already ${unit.status}`, 409, 'ALREADY_OUT_OF_STOCK');
    }

    if (unit.status === 'archived') {
      throw new AppError(`Archived unit ${unit.sku} cannot be marked as sold`, 409, 'UNIT_ARCHIVED');
    }

    return {
      status: unit.quantity <= 1 ? 'sold' : 'out_of_stock',
      quantity: 0,
    };
  }
}
