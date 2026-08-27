import { factories } from '@strapi/strapi';

const publicRead = {
  find: { auth: false as const },
  findOne: { auth: false as const },
};

export default factories.createCoreRouter('api::tenant.tenant', {
  config: publicRead,
});
