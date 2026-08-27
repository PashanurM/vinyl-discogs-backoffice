import { AppError } from '../errors';
import { validateListingPayload } from './completeness';
import type {
  CompletenessResult,
  DiscogsConnector,
  DiscogsRelease,
  DiscogsReleaseSummary,
  LocalStockUpdate,
  PublishedListing,
  SellableUnitSnapshot,
  VinylCondition,
} from './types';

const CONDITION_MAP: Record<VinylCondition, string> = {
  mint: 'Mint (M)',
  near_mint: 'Near Mint (NM or M-)',
  very_good_plus: 'Very Good Plus (VG+)',
  very_good: 'Very Good (VG)',
  good_plus: 'Good Plus (G+)',
  good: 'Good (G)',
  fair: 'Fair (F)',
  poor: 'Poor (P)',
};

interface DiscogsApiOptions {
  token: string;
  userAgent: string;
}

interface DiscogsSearchResult {
  id: number;
  master_id?: number;
  title?: string;
  year?: string | number;
  country?: string;
  format?: string[];
  label?: string[];
  catno?: string;
  barcode?: string[];
  resource_url?: string;
  thumb?: string;
}

interface DiscogsReleasePayload {
  id: number;
  master_id?: number;
  title?: string;
  year?: number;
  country?: string;
  notes?: string;
  uri?: string;
  thumb?: string;
  artists?: Array<{ name: string }>;
  labels?: Array<{ name: string; catno?: string }>;
  formats?: Array<{ name: string; qty?: string; descriptions?: string[] }>;
  identifiers?: Array<{ type: string; value: string }>;
  tracklist?: Array<{ title: string }>;
}

interface DiscogsListingPayload {
  listing_id?: number;
  id?: number;
  uri?: string;
  resource_url?: string;
}

export class ApiDiscogsConnector implements DiscogsConnector {
  readonly mode = 'api' as const;

  constructor(private readonly options: DiscogsApiOptions) {}

  async searchReleases(query: string): Promise<DiscogsReleaseSummary[]> {
    const params = new URLSearchParams({
      q: query,
      type: 'release',
      per_page: '10',
    });
    const payload = await this.request<{ results?: DiscogsSearchResult[] }>(
      `/database/search?${params.toString()}`
    );

    return (payload.results ?? []).map((result) => {
      const [artist, ...titleParts] = (result.title ?? '').split(' - ');
      return {
        id: String(result.id),
        masterId: result.master_id ? String(result.master_id) : undefined,
        title: titleParts.join(' - ') || result.title || '',
        artist: titleParts.length ? artist : result.title || '',
        year: result.year ? Number(result.year) : undefined,
        country: result.country,
        format: result.format?.[0],
        label: result.label?.[0],
        catalogNumber: result.catno,
        barcode: result.barcode?.[0],
        resourceUrl: result.resource_url,
        thumb: result.thumb,
      };
    });
  }

  async getRelease(releaseId: string): Promise<DiscogsRelease> {
    const payload = await this.request<DiscogsReleasePayload>(`/releases/${releaseId}`);
    const format = payload.formats?.[0];
    const formatLabel = [format?.qty && format.qty !== '1' ? `${format.qty}x` : '', format?.name, format?.descriptions?.[0]]
      .filter(Boolean)
      .join(' ')
      .replace('x ', 'x');

    return {
      id: String(payload.id),
      masterId: payload.master_id ? String(payload.master_id) : undefined,
      title: payload.title ?? '',
      artist: payload.artists?.map((artist) => artist.name).join(', ') ?? '',
      year: payload.year,
      country: payload.country,
      format: formatLabel || undefined,
      label: payload.labels?.[0]?.name,
      catalogNumber: payload.labels?.[0]?.catno,
      barcode: payload.identifiers?.find((identifier) => identifier.type === 'Barcode')?.value,
      resourceUrl: payload.uri,
      thumb: payload.thumb,
      description: payload.notes,
      tracklist: payload.tracklist?.map((track) => track.title),
    };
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

    const payload = await this.request<DiscogsListingPayload>('/marketplace/listings', {
      method: 'POST',
      body: JSON.stringify({
        release_id: Number(unit.product.discogsReleaseId),
        condition: CONDITION_MAP[unit.mediaCondition],
        sleeve_condition: CONDITION_MAP[unit.sleeveCondition],
        price: unit.price,
        comments: unit.sellerComment ?? '',
        allow_offers: false,
        status: 'For Sale',
        external_id: unit.sku,
      }),
    });

    const listingId = String(payload.listing_id ?? payload.id ?? '');
    if (!listingId) {
      throw new AppError('Discogs API did not return a listing id', 502, 'DISCOGS_PUBLISH_FAILED');
    }

    return {
      externalListingId: listingId,
      externalUrl: payload.uri ?? `https://www.discogs.com/sell/item/${listingId}`,
      publishedPrice: unit.price,
      currency: unit.currency,
      status: 'published',
    };
  }

  async markLocalSoldOrOutOfStock(unit: SellableUnitSnapshot): Promise<LocalStockUpdate> {
    if (unit.status === 'sold' || unit.status === 'out_of_stock') {
      throw new AppError(`Unit ${unit.sku} is already ${unit.status}`, 409, 'ALREADY_OUT_OF_STOCK');
    }

    return {
      status: unit.quantity <= 1 ? 'sold' : 'out_of_stock',
      quantity: 0,
    };
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`https://api.discogs.com${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Discogs token=${this.options.token}`,
        'User-Agent': this.options.userAgent,
        ...(init.headers ?? {}),
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new AppError(
        `Discogs API error ${response.status}: ${body.slice(0, 300)}`,
        response.status >= 500 ? 502 : response.status,
        'DISCOGS_API_ERROR'
      );
    }

    if (response.status === 204) {
      return {} as T;
    }

    return (await response.json()) as T;
  }
}
