import { factories } from '@strapi/strapi';
import { attachDiscogsRelease } from '../../../services/vinyl-workflow';

export default factories.createCoreService('api::product.product', ({ strapi }) => ({
  attachDiscogsRelease(input: { productId: string; releaseId: string; tenantId?: string }) {
    return attachDiscogsRelease(strapi, input);
  },
}));
