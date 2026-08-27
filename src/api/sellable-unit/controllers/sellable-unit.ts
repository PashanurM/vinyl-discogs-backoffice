import { factories } from '@strapi/strapi';

export default factories.createCoreController(
  'api::sellable-unit.sellable-unit',
  ({ strapi }) => ({
    async checkDiscogsCompleteness(ctx) {
      const service = strapi.service('api::sellable-unit.sellable-unit');
      const body = (ctx.request.body ?? {}) as Record<string, unknown>;
      const payload = (body.data as Record<string, unknown> | undefined) ?? body;
      const result = await service.checkDiscogsCompleteness({
        unitId: String(ctx.params.id),
        tenantId: payload.tenantId ? String(payload.tenantId) : undefined,
      });
      ctx.body = { data: result };
    },

    async publishDiscogs(ctx) {
      const service = strapi.service('api::sellable-unit.sellable-unit');
      const body = (ctx.request.body ?? {}) as Record<string, unknown>;
      const payload = (body.data as Record<string, unknown> | undefined) ?? body;
      const result = await service.publishDiscogs({
        unitId: String(ctx.params.id),
        tenantId: payload.tenantId ? String(payload.tenantId) : undefined,
      });
      ctx.body = { data: result };
    },

    async simulateDiscogsSale(ctx) {
      const service = strapi.service('api::sellable-unit.sellable-unit');
      const body = (ctx.request.body ?? {}) as Record<string, unknown>;
      const payload = (body.data as Record<string, unknown> | undefined) ?? body;
      const result = await service.simulateDiscogsSale({
        unitId: String(ctx.params.id),
        tenantId: payload.tenantId ? String(payload.tenantId) : undefined,
      });
      ctx.body = { data: result };
    },
  })
);
