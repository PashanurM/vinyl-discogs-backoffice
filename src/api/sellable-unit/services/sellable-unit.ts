import { factories } from '@strapi/strapi';
import {
  checkDiscogsCompleteness,
  publishDiscogsListing,
  simulateDiscogsSale,
} from '../../../services/vinyl-workflow';

export default factories.createCoreService(
  'api::sellable-unit.sellable-unit',
  ({ strapi }) => ({
    checkDiscogsCompleteness(input: { unitId: string; tenantId?: string }) {
      return checkDiscogsCompleteness(strapi, input);
    },
    publishDiscogs(input: { unitId: string; tenantId?: string }) {
      return publishDiscogsListing(strapi, input);
    },
    simulateDiscogsSale(input: { unitId: string; tenantId?: string }) {
      return simulateDiscogsSale(strapi, input);
    },
  })
);
