import type { Core } from '@strapi/strapi';
import { seedDemoData } from './bootstrap/seed';
import { generateNextSku } from './services/sku';

function registerContentApiParams(strapi: Core.Strapi) {
  strapi.contentAPI.addQueryParams({
    tenantId: {
      schema: (z) => z.string().min(1).max(64).optional(),
    },
    q: {
      schema: (z) => z.string().max(200).optional(),
    },
  });

  strapi.contentAPI.addInputParams({
    tenantId: {
      schema: (z) => z.string().min(1).max(64).optional(),
    },
    releaseId: {
      schema: (z) => z.union([z.string(), z.number()]).optional(),
    },
  });
}

function registerSkuGeneration(strapi: Core.Strapi) {
  strapi.documents.use(async (ctx, next) => {
    if (ctx.uid === 'api::sellable-unit.sellable-unit' && ctx.action === 'create') {
      const data = ctx.params.data as Record<string, unknown>;
      delete data.sku; // never trust a client-sent SKU
      data.sku = await generateNextSku(strapi);
      data.currency = data.currency || 'EUR';
      data.quantity = data.quantity ?? 1;
      data.status = data.status || 'available';
    }

    if (ctx.uid === 'api::sellable-unit.sellable-unit' && ctx.action === 'update') {
      const data = ctx.params.data as Record<string, unknown> | undefined;
      if (data) {
        delete data.sku;
      }
    }

    if (ctx.uid === 'api::product.product' && ctx.action === 'create') {
      const data = ctx.params.data as Record<string, unknown>;
      data.productType = 'vinyl';
    }

    if (ctx.uid === 'api::channel-listing.channel-listing' && ctx.action === 'create') {
      const data = ctx.params.data as Record<string, unknown>;
      data.channel = data.channel || 'discogs';
      data.status = data.status || 'not_published';
    }

    return next();
  });
}

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    registerContentApiParams(strapi);
    registerSkuGeneration(strapi);
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await seedDemoData(strapi);
  },
};
