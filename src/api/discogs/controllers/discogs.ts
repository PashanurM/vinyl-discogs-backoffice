import { searchDiscogsReleases } from '../../../services/vinyl-workflow';

export default {
  async search(ctx: { query: Record<string, unknown>; body: unknown }) {
    const query = ctx.query as Record<string, unknown>;
    const result = await searchDiscogsReleases(strapi, {
      tenantId: String(query.tenantId ?? ''),
      q: String(query.q ?? ''),
    });
    ctx.body = { data: result };
  },
};
