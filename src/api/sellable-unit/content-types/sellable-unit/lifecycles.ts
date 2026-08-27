import { generateNextSku } from '../../../../services/sku';

export default {
  async beforeCreate(event: { params: { data: Record<string, unknown> } }) {
    const { data } = event.params;
    if (!data.sku) {
      data.sku = await generateNextSku(strapi);
    }
    if (!data.currency) {
      data.currency = 'EUR';
    }
    if (data.quantity === undefined || data.quantity === null) {
      data.quantity = 1;
    }
  },

  async beforeUpdate(event: { params: { data?: Record<string, unknown> } }) {
    if (event.params.data) {
      delete event.params.data.sku;
    }
  },
};
