export default {
  type: 'content-api' as const,
  routes: [
    {
      method: 'POST',
      path: '/products/:id/attach-discogs-release',
      handler: 'api::product.product.attachDiscogsRelease',
      config: {
        auth: false as const,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
