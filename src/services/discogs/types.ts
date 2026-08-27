export const DISCOGS_CHANNEL = 'discogs' as const;

export type MarketplaceChannel = typeof DISCOGS_CHANNEL;
export type DiscogsConnectorMode = 'mock' | 'api';

export type VinylCondition =
  | 'mint'
  | 'near_mint'
  | 'very_good_plus'
  | 'very_good'
  | 'good_plus'
  | 'good'
  | 'fair'
  | 'poor';

export type SaleStatus = 'available' | 'reserved' | 'sold' | 'out_of_stock' | 'archived';

export interface DiscogsReleaseSummary {
  id: string;
  masterId?: string;
  title: string;
  artist: string;
  year?: number;
  country?: string;
  format?: string;
  label?: string;
  catalogNumber?: string;
  barcode?: string;
  resourceUrl?: string;
  thumb?: string;
}

export interface DiscogsRelease extends DiscogsReleaseSummary {
  description?: string;
  tracklist?: string[];
}

export interface CompletenessIssue {
  field: string;
  message: string;
}

export interface CompletenessResult {
  valid: boolean;
  errors: CompletenessIssue[];
  warnings: CompletenessIssue[];
}

export interface PublishedListing {
  externalListingId: string;
  externalUrl: string;
  publishedPrice: number;
  currency: string;
  status: 'published';
}

export interface LocalStockUpdate {
  status: Extract<SaleStatus, 'sold' | 'out_of_stock'>;
  quantity: number;
}

export interface TenantSnapshot {
  documentId: string;
  name: string;
  slug: string;
  status: 'active' | 'inactive';
}

export interface ProductSnapshot {
  documentId: string;
  productType: 'vinyl';
  title: string;
  artist: string;
  description?: string | null;
  label?: string | null;
  year?: number | null;
  country?: string | null;
  format?: string | null;
  catalogNumber?: string | null;
  barcode?: string | null;
  discogsReleaseId?: string | null;
  discogsMasterId?: string | null;
}

export interface SellableUnitSnapshot {
  documentId: string;
  sku: string;
  price: number;
  currency: string;
  mediaCondition: VinylCondition;
  sleeveCondition: VinylCondition;
  sellerComment?: string | null;
  status: SaleStatus;
  quantity: number;
  internalLocation?: string | null;
  tenant: TenantSnapshot;
  product: ProductSnapshot;
}

export interface DiscogsConnector {
  readonly mode: DiscogsConnectorMode;
  searchReleases(query: string): Promise<DiscogsReleaseSummary[]>;
  getRelease(releaseId: string): Promise<DiscogsRelease>;
  validateListingPayload(unit: SellableUnitSnapshot): CompletenessResult;
  publishListing(unit: SellableUnitSnapshot): Promise<PublishedListing>;
  markLocalSoldOrOutOfStock(unit: SellableUnitSnapshot): Promise<LocalStockUpdate>;
}
