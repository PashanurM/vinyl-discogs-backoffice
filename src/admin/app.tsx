import { MusicNotes } from '@strapi/icons';
import type { StrapiApp } from '@strapi/strapi/admin';
import { darkTheme, lightTheme } from './theme';
import './extensions/admin.css';

export default {
  config: {
    locales: ['en', 'fr'],
    tutorials: false,
    notifications: { releases: false },
    theme: {
      light: lightTheme,
      dark: darkTheme,
    },
  },
  register(app: StrapiApp) {
    app.addMenuLink({
      to: '/vinyl-desk',
      icon: MusicNotes,
      intlLabel: {
        id: 'vinyl-desk.menu',
        defaultMessage: 'Vinyl Desk',
      },
      Component: async () => {
        const mod = await import('./pages/VinylDesk');
        return mod;
      },
      permissions: [],
      position: 1,
    });
  },
  bootstrap() {},
};
