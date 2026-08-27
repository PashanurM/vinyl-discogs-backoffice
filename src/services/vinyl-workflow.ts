import type { Core } from '@strapi/strapi';
import { createDiscogsConnectorFromEnv } from './discogs/factory';
import { DISCOGS_CHANNEL } from './discogs/types';
import type {
  DiscogsConnector,
  ProductSnapshot,
  SellableUnitSnapshot,
  TenantSnapshot,
  VinylCondition,
} from './discogs/types';
import { requireOneByAnyId } from './documents';
import { AppError, CompletenessError } from './errors';
import { logSyncSafely } from './sync-logger';
import { assertTenantScope, isActiveTenant } from './tenant-scope';

const UNIT_POPULATE = {
  tenant: true,
  product: {
    populate: {
      tenant: true,
    },
  },
};

function connector(): DiscogsConnector {
  return createDiscogsConnectorFromEnv();
}

function toTenantSnapshot(tenant: any): TenantSnapshot {
  return {
    documentId: tenant.documentId,
    name: tenant.name,
    slug: tenant.slug,
    status: tenant.status,
  };
}

function toProductSnapshot(product: any): ProductSnapshot {
  return {
    documentId: product.documentId,
    productType: product.productType,
    title: product.title,
    artist: product.artist,
    description: product.description,
    label: product.label,
    year: product.year,
    country: product.country,
    format: product.format,
    catalogNumber: product.catalogNumber,
    barcode: product.barcode,
    discogsReleaseId: product.discogsReleaseId,
    discogsMasterId: product.discogsMasterId,
  };
}

function toUnitSnapshot(unit: any): SellableUnitSnapshot {
  if (!unit.tenant || !unit.product) {
    throw new AppError('Sellable unit is missing tenant or product relation', 500, 'INCONSISTENT_UNIT');
  }

  return {
    documentId: unit.documentId,
    sku: unit.sku,
    price: Number(unit.price),
    currency: unit.currency,
    mediaCondition: unit.mediaCondition as VinylCondition,
    sleeveCondition: unit.sleeveCondition as VinylCondition,
    sellerComment: unit.sellerComment,
    status: unit.status,
    quantity: Number(unit.quantity),
    internalLocation: unit.internalLocation,
    tenant: toTenantSnapshot(unit.tenant),
    product: toProductSnapshot(unit.product),
  };
}

async function requireActiveTenant(strapi: Core.Strapi, tenantId: string) {
  const tenant = await requireOneByAnyId(strapi, 'api::tenant.tenant', tenantId, 'Tenant');
  if (!isActiveTenant(tenant as { status?: string })) {
    throw new AppError(`Tenant ${(tenant as any).slug ?? tenantId} is inactive`, 403, 'TENANT_INACTIVE');
  }
  return tenant;
}

async function loadScopedUnit(strapi: Core.Strapi, unitId: string, tenantId?: string) {
  const unit = await requireOneByAnyId(
    strapi,
    'api::sellable-unit.sellable-unit',
    unitId,
    'Sellable unit',
    { populate: UNIT_POPULATE }
  );
  const scopedTenantId = assertTenantScope(unit as { tenant?: unknown }, tenantId);
  await requireActiveTenant(strapi, scopedTenantId);
  return { unit, snapshot: toUnitSnapshot(unit), tenantId: scopedTenantId };
}

export async function searchDiscogsReleases(
  strapi: Core.Strapi,
  input: { tenantId: string; q: string }
) {
  if (!input.tenantId) {
    throw new AppError('tenantId is required', 400, 'MISSING_TENANT');
  }

  const tenant = await requireActiveTenant(strapi, input.tenantId);
  const discogs = connector();

  try {
    const results = await discogs.searchReleases(input.q);
    await logSyncSafely(strapi, {
      tenantId: (tenant as any).documentId,
      action: 'search_release',
      status: 'success',
      message: `Discogs search (${discogs.mode}) for "${input.q || '*'}" returned ${results.length} release(s)`,
      payload: { query: input.q, mode: discogs.mode, resultIds: results.map((item) => item.id) },
    });

    return {
      mode: discogs.mode,
      query: input.q,
      results,
    };
  } catch (error) {
    await logSyncSafely(strapi, {
      tenantId: (tenant as any).documentId,
      action: 'search_release',
      status: 'failed',
      message: (error as Error).message,
      payload: { query: input.q, mode: discogs.mode },
    });
    throw error;
  }
}

export async function attachDiscogsRelease(
  strapi: Core.Strapi,
  input: { productId: string; releaseId: string; tenantId?: string }
) {
  if (!input.releaseId) {
    throw new AppError('releaseId is required', 400, 'MISSING_RELEASE_ID');
  }

  const product = await requireOneByAnyId(strapi, 'api::product.product', input.productId, 'Product', {
    populate: { tenant: true },
  });
  const tenantId = assertTenantScope(product as { tenant?: unknown }, input.tenantId);
  await requireActiveTenant(strapi, tenantId);

  const discogs = connector();
  const release = await discogs.getRelease(input.releaseId);
  const current = product as any;

  const updated = await strapi.documents('api::product.product').update({
    documentId: current.documentId,
    data: {
      discogsReleaseId: release.id,
      discogsMasterId: release.masterId ?? current.discogsMasterId,
      title: current.title || release.title,
      artist: current.artist || release.artist,
      description: current.description || release.description,
      label: current.label || release.label,
      year: current.year || release.year,
      country: current.country || release.country,
      format: current.format || release.format,
      catalogNumber: current.catalogNumber || release.catalogNumber,
      barcode: current.barcode || release.barcode,
    } as any,
  });

  return {
    mode: discogs.mode,
    product: updated,
    release,
  };
}

export async function checkDiscogsCompleteness(
  strapi: Core.Strapi,
  input: { unitId: string; tenantId?: string }
) {
  const { snapshot, tenantId, unit } = await loadScopedUnit(strapi, input.unitId, input.tenantId);
  const discogs = connector();
  const completeness = discogs.validateListingPayload(snapshot);

  await logSyncSafely(strapi, {
    tenantId,
    action: 'check_completeness',
    status: completeness.valid ? 'success' : 'failed',
    message: completeness.valid
      ? `Unit ${snapshot.sku} is ready to publish on Discogs`
      : `Unit ${snapshot.sku} is incomplete: ${completeness.errors.map((item) => item.field).join(', ')}`,
    productId: snapshot.product.documentId,
    sellableUnitId: snapshot.documentId,
    payload: completeness,
  });

  return {
    mode: discogs.mode,
    sku: snapshot.sku,
    completeness,
    unit,
  };
}

async function findDiscogsListing(strapi: Core.Strapi, unitDocumentId: string) {
  const listings = await strapi.documents('api::channel-listing.channel-listing').findMany({
    filters: {
      channel: { $eq: DISCOGS_CHANNEL },
      sellableUnit: { documentId: { $eq: unitDocumentId } },
    } as any,
    limit: 1,
  });

  return listings[0] ?? null;
}

export async function publishDiscogsListing(
  strapi: Core.Strapi,
  input: { unitId: string; tenantId?: string }
) {
  const { snapshot, tenantId } = await loadScopedUnit(strapi, input.unitId, input.tenantId);
  const discogs = connector();
  const completeness = discogs.validateListingPayload(snapshot);

  if (!completeness.valid) {
    await logSyncSafely(strapi, {
      tenantId,
      action: 'publish_listing',
      status: 'failed',
      message: `Publication blocked for ${snapshot.sku}`,
      productId: snapshot.product.documentId,
      sellableUnitId: snapshot.documentId,
      payload: completeness,
    });
    throw new CompletenessError(completeness.errors.map((item) => item.message));
  }

  const existing = await findDiscogsListing(strapi, snapshot.documentId);

  try {
    const published = await discogs.publishListing(snapshot);
    const listingPayload = {
      tenant: tenantId,
      sellableUnit: snapshot.documentId,
      channel: DISCOGS_CHANNEL,
      externalListingId: published.externalListingId,
      externalUrl: published.externalUrl,
      status: 'published' as const,
      publishedPrice: published.publishedPrice,
      lastSyncedAt: new Date().toISOString(),
      lastErrorMessage: null,
    };

    const listing = existing
      ? await strapi.documents('api::channel-listing.channel-listing').update({
          documentId: (existing as any).documentId,
          data: listingPayload as any,
        })
      : await strapi.documents('api::channel-listing.channel-listing').create({
          data: listingPayload as any,
        });

    await logSyncSafely(strapi, {
      tenantId,
      action: 'publish_listing',
      status: 'success',
      message: `Published ${snapshot.sku} to Discogs as ${published.externalListingId}`,
      productId: snapshot.product.documentId,
      sellableUnitId: snapshot.documentId,
      channelListingId: (listing as any).documentId,
      payload: { mode: discogs.mode, published },
    });

    return {
      mode: discogs.mode,
      listing,
      published,
    };
  } catch (error) {
    const message = (error as Error).message;
    const failedPayload = {
      tenant: tenantId,
      sellableUnit: snapshot.documentId,
      channel: DISCOGS_CHANNEL,
      status: 'failed' as const,
      lastSyncedAt: new Date().toISOString(),
      lastErrorMessage: message,
    };

    const listing = existing
      ? await strapi.documents('api::channel-listing.channel-listing').update({
          documentId: (existing as any).documentId,
          data: failedPayload as any,
        })
      : await strapi.documents('api::channel-listing.channel-listing').create({
          data: failedPayload as any,
        });

    await logSyncSafely(strapi, {
      tenantId,
      action: 'publish_listing',
      status: 'failed',
      message,
      productId: snapshot.product.documentId,
      sellableUnitId: snapshot.documentId,
      channelListingId: (listing as any).documentId,
      payload: { mode: discogs.mode },
    });

    throw error;
  }
}

export async function simulateDiscogsSale(
  strapi: Core.Strapi,
  input: { unitId: string; tenantId?: string }
) {
  const { snapshot, tenantId, unit } = await loadScopedUnit(strapi, input.unitId, input.tenantId);
  const discogs = connector();
  const stockUpdate = await discogs.markLocalSoldOrOutOfStock(snapshot);

  const updatedUnit = await strapi.documents('api::sellable-unit.sellable-unit').update({
    documentId: (unit as any).documentId,
    data: {
      status: stockUpdate.status,
      quantity: stockUpdate.quantity,
    } as any,
  });

  const listing = await findDiscogsListing(strapi, snapshot.documentId);
  let updatedListing: any = listing;
  if (listing) {
    updatedListing = await strapi.documents('api::channel-listing.channel-listing').update({
      documentId: (listing as any).documentId,
      data: {
        lastSyncedAt: new Date().toISOString(),
        lastErrorMessage: null,
      } as any,
    });
  }

  await logSyncSafely(strapi, {
    tenantId,
    action: 'mark_local_out_of_stock',
    status: 'success',
    message: `Simulated Discogs sale for ${snapshot.sku}: status=${stockUpdate.status}`,
    productId: snapshot.product.documentId,
    sellableUnitId: snapshot.documentId,
    channelListingId: listing ? (listing as any).documentId : undefined,
    payload: { mode: discogs.mode, stockUpdate },
  });

  return {
    mode: discogs.mode,
    unit: updatedUnit,
    listing: updatedListing,
    stockUpdate,
  };
}
