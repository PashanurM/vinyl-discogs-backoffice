import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::product.product', {
  config: {
    find: { auth: false as const },
    findOne: { auth: false as const },
  },
});
