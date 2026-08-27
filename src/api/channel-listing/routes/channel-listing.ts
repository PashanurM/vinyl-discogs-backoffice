import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::channel-listing.channel-listing', {
  config: {
    find: { auth: false as const },
    findOne: { auth: false as const },
  },
});
