import type { Core } from '@strapi/strapi';
import { DISCOGS_CHANNEL } from './discogs/types';

export type SyncAction =
  | 'search_release'
  | 'check_completeness'
  | 'publish_listing'
  | 'mark_local_out_of_stock';

export interface SyncLogInput {
  tenantId: string;
  action: SyncAction;
  status: 'success' | 'failed' | 'skipped';
  message: string;
  productId?: string;
  sellableUnitId?: string;
  channelListingId?: string;
  payload?: unknown;
}

export async function logMarketplaceSync(strapi: Core.Strapi, input: SyncLogInput) {
  return strapi.documents('api::marketplace-sync-event.marketplace-sync-event').create({
    data: {
      tenant: input.tenantId,
      channel: DISCOGS_CHANNEL,
      action: input.action,
      status: input.status,
      message: input.message,
      product: input.productId,
      sellableUnit: input.sellableUnitId,
      channelListing: input.channelListingId,
      technicalPayload: input.payload ?? null,
      occurredAt: new Date().toISOString(),
    } as any,
  });
}

export async function logSyncSafely(strapi: Core.Strapi, input: SyncLogInput) {
  try {
    return await logMarketplaceSync(strapi, input);
  } catch (error) {
    strapi.log.error(`Failed to persist marketplace sync event: ${(error as Error).message}`);
    return null;
  }
}
