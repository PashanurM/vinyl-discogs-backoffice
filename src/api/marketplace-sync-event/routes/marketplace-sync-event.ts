import { factories } from '@strapi/strapi';

export default factories.createCoreRouter(
  'api::marketplace-sync-event.marketplace-sync-event',
  {
    config: {
      find: { auth: false as const },
      findOne: { auth: false as const },
    },
  }
);
