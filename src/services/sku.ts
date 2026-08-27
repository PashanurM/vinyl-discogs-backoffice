export const SKU_PREFIX = 'VIN';
export const SKU_PADDING = 6;

// VIN-000001, VIN-000002, ...
export function formatSku(sequence: number): string {
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new Error('SKU sequence must be a positive integer');
  }

  return `${SKU_PREFIX}-${String(sequence).padStart(SKU_PADDING, '0')}`;
}

export function parseSku(sku: string): number | null {
  const match = new RegExp(`^${SKU_PREFIX}-(\\d{${SKU_PADDING}})$`).exec(sku);
  if (!match) {
    return null;
  }

  return Number(match[1]);
}

export function nextSkuFromExisting(existingSkus: string[]): string {
  const max = existingSkus.reduce((current, sku) => {
    const parsed = parseSku(sku);
    return parsed !== null && parsed > current ? parsed : current;
  }, 0);

  return formatSku(max + 1);
}

export async function generateNextSku(strapi: any): Promise<string> {
  const rows = await strapi.db.query('api::sellable-unit.sellable-unit').findMany({
    select: ['sku'],
    where: { sku: { $notNull: true } },
    orderBy: { sku: 'desc' },
    limit: 50,
  });

  return nextSkuFromExisting(
    (rows as Array<{ sku?: string | null }>)
      .map((row) => row.sku)
      .filter((sku): sku is string => Boolean(sku))
  );
}
