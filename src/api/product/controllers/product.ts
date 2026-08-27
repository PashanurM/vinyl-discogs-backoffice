import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::product.product', ({ strapi }) => ({
  async attachDiscogsRelease(ctx) {
    const workflow = strapi.service('api::product.product');
    const body = (ctx.request.body ?? {}) as Record<string, unknown>;
    const payload = (body.data as Record<string, unknown> | undefined) ?? body;
    const result = await workflow.attachDiscogsRelease({
      productId: String(ctx.params.id),
      releaseId: String(payload.releaseId ?? ''),
      tenantId: payload.tenantId ? String(payload.tenantId) : undefined,
    });
    ctx.body = { data: result };
  },
}));
