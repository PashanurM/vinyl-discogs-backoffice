export default {
  type: 'content-api' as const,
  routes: [
    {
      method: 'GET',
      path: '/discogs/search',
      handler: 'api::discogs.discogs.search',
      config: {
        auth: false as const,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
