export default {
  type: 'content-api' as const,
  routes: [
    {
      method: 'POST',
      path: '/sellable-units/:id/check-discogs-completeness',
      handler: 'api::sellable-unit.sellable-unit.checkDiscogsCompleteness',
      config: {
        auth: false as const,
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/sellable-units/:id/publish-discogs',
      handler: 'api::sellable-unit.sellable-unit.publishDiscogs',
      config: {
        auth: false as const,
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/sellable-units/:id/simulate-discogs-sale',
      handler: 'api::sellable-unit.sellable-unit.simulateDiscogsSale',
      config: {
        auth: false as const,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
