import type { Core } from '@strapi/strapi';

const DEFAULT_ADMIN_EMAIL = 'admin@vinyl-backoffice.local';
const DEFAULT_TENANT_SLUG = 'demo-records';

async function ensureAdmin(strapi: Core.Strapi) {
  const email = process.env.SEED_ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!password) {
    strapi.log.warn(
      '[seed] SEED_ADMIN_PASSWORD is not set. Skipping admin seed. Create the first admin in the Strapi wizard.'
    );
    return;
  }

  const userService = strapi.service('admin::user');
  const existing = await userService.findOneByEmail(email);

  if (existing) {
    strapi.log.info(`[seed] Admin already exists: ${email}`);
    return;
  }

  const hasAnyAdmin = await userService.exists();
  if (!hasAnyAdmin) {
    await userService.createFirstAdmin({
      email,
      password,
      firstname: 'Demo',
      lastname: 'Admin',
    });
    strapi.log.info(`[seed] Created first admin ${email}`);
    return;
  }

  strapi.log.info('[seed] An admin already exists. Skipping additional admin creation.');
}

async function ensureDemoTenant(strapi: Core.Strapi) {
  const existing = await strapi.documents('api::tenant.tenant').findMany({
    filters: { slug: { $eq: DEFAULT_TENANT_SLUG } } as any,
    limit: 1,
  });

  if (existing.length > 0) {
    strapi.log.info(`[seed] Tenant ${DEFAULT_TENANT_SLUG} already exists`);
    return existing[0];
  }

  const tenant = await strapi.documents('api::tenant.tenant').create({
    data: {
      name: 'Demo Records',
      slug: DEFAULT_TENANT_SLUG,
      status: 'active',
    } as any,
  });

  strapi.log.info(`[seed] Created tenant Demo Records (${DEFAULT_TENANT_SLUG})`);
  return tenant;
}

async function ensureDemoProduct(strapi: Core.Strapi, tenantId: string) {
  const existing = await strapi.documents('api::product.product').findMany({
    filters: {
      tenant: { documentId: { $eq: tenantId } },
      title: { $eq: 'Discovery' },
    } as any,
    limit: 1,
  });

  if (existing.length > 0) {
    strapi.log.info('[seed] Demo vinyl product already exists');
    return existing[0];
  }

  const product = await strapi.documents('api::product.product').create({
    data: {
      tenant: tenantId,
      productType: 'vinyl',
      title: 'Discovery',
      artist: 'Daft Punk',
      description: 'Demo catalog sheet. Discogs release is attached during the test path.',
      label: 'Virgin',
      year: 2001,
      country: 'France',
      format: '2xLP',
    } as any,
  });

  strapi.log.info('[seed] Created demo vinyl product Daft Punk - Discovery');
  return product;
}

async function ensureDemoUnit(strapi: Core.Strapi, tenantId: string, productId: string) {
  const existing = await strapi.documents('api::sellable-unit.sellable-unit').findMany({
    filters: {
      tenant: { documentId: { $eq: tenantId } },
      product: { documentId: { $eq: productId } },
    } as any,
    limit: 1,
  });

  if (existing.length > 0) {
    strapi.log.info(`[seed] Demo sellable unit already exists (${(existing[0] as any).sku})`);
    return existing[0];
  }

  const unit = await strapi.documents('api::sellable-unit.sellable-unit').create({
    data: {
      tenant: tenantId,
      product: productId,
      price: 35,
      currency: 'EUR',
      mediaCondition: 'near_mint',
      sleeveCondition: 'very_good_plus',
      sellerComment: 'Copy stored in bin A1, ready for Discogs.',
      status: 'available',
      quantity: 1,
      internalLocation: 'A1-BIN-01',
    } as any,
  });

  strapi.log.info(`[seed] Created demo sellable unit ${(unit as any).sku}`);
  return unit;
}

export async function seedDemoData(strapi: Core.Strapi) {
  await ensureAdmin(strapi);
  const tenant = await ensureDemoTenant(strapi);
  const product = await ensureDemoProduct(strapi, (tenant as any).documentId);
  const unit = await ensureDemoUnit(strapi, (tenant as any).documentId, (product as any).documentId);

  strapi.log.info(
    `[seed] Demo IDs — tenant=${(tenant as any).documentId} product=${(product as any).documentId} unit=${(unit as any).documentId}`
  );
}
