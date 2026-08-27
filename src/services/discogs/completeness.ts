import type { CompletenessIssue, CompletenessResult, SellableUnitSnapshot } from './types';

function issue(field: string, message: string): CompletenessIssue {
  return { field, message };
}

export function validateListingPayload(unit: SellableUnitSnapshot): CompletenessResult {
  const errors: CompletenessIssue[] = [];
  const warnings: CompletenessIssue[] = [];

  if (unit.tenant.status !== 'active') {
    errors.push(issue('tenant.status', 'Tenant must be active before publishing to Discogs'));
  }

  if (unit.product.productType !== 'vinyl') {
    errors.push(issue('product.productType', 'Only vinyl products can be published to Discogs in this scope'));
  }

  if (!unit.product.discogsReleaseId) {
    errors.push(issue('product.discogsReleaseId', 'A Discogs release must be attached to the catalog product'));
  }

  if (!unit.product.title?.trim()) {
    errors.push(issue('product.title', 'Product title is required'));
  }

  if (!unit.product.artist?.trim()) {
    errors.push(issue('product.artist', 'Product artist is required'));
  }

  if (!unit.sku) {
    errors.push(issue('sku', 'SKU must be generated before publishing'));
  }

  if (typeof unit.price !== 'number' || Number.isNaN(unit.price) || unit.price <= 0) {
    errors.push(issue('price', 'A strictly positive price is required'));
  }

  if (!unit.currency) {
    errors.push(issue('currency', 'Currency is required'));
  }

  if (!unit.mediaCondition) {
    errors.push(issue('mediaCondition', 'Disc media condition is required'));
  }

  if (!unit.sleeveCondition) {
    errors.push(issue('sleeveCondition', 'Sleeve condition is required'));
  }

  if (unit.status !== 'available') {
    errors.push(issue('status', `Unit must be available to publish, current status is ${unit.status}`));
  }

  if (unit.quantity < 1) {
    errors.push(issue('quantity', 'Quantity must be at least 1 to publish a listing'));
  }

  if (!unit.product.year) {
    warnings.push(issue('product.year', 'Year is missing from the catalog sheet'));
  }

  if (!unit.product.label) {
    warnings.push(issue('product.label', 'Label is missing from the catalog sheet'));
  }

  if (!unit.product.format) {
    warnings.push(issue('product.format', 'Format is missing from the catalog sheet'));
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
