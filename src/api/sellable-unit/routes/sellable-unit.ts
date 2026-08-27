import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::sellable-unit.sellable-unit', {
  config: {
    find: { auth: false as const },
    findOne: { auth: false as const },
  },
});
