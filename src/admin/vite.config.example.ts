import { mergeConfig, type UserConfig } from 'vite';

export default (config: UserConfig) => {
  // Vite needs the merged config back, otherwise the admin build drops custom aliases.
  return mergeConfig(config, {
    resolve: {
      alias: {
        '@': '/src',
      },
    },
  });
};
