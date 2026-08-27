import type { Core } from '@strapi/strapi';
import { AppError } from '../services/errors';

export default (_config: unknown, { strapi: _strapi }: { strapi: Core.Strapi }) => {
  return async (ctx: { status: number; body: unknown }, next: () => Promise<void>) => {
    try {
      await next();
    } catch (error) {
      if (error instanceof AppError) {
        ctx.status = error.status;
        ctx.body = {
          error: {
            status: error.status,
            name: error.code,
            message: error.message,
            details: error.details ?? {},
          },
        };
        return;
      }

      throw error;
    }
  };
};
