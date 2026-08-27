import type { Core } from '@strapi/strapi';
import { AppError, NotFoundError } from './errors';

type Populate = Record<string, unknown> | string[];

export async function findOneByAnyId(
  strapi: Core.Strapi,
  uid: any,
  id: string,
  options: { populate?: Populate } = {}
) {
  if (!id) {
    throw new AppError('Missing resource id', 400, 'MISSING_ID');
  }

  const byDocumentId = await strapi.documents(uid).findOne({
    documentId: id,
    populate: options.populate as any,
  });

  if (byDocumentId) {
    return byDocumentId;
  }

  if (/^\d+$/.test(id)) {
    const matches = await strapi.documents(uid).findMany({
      filters: { id: { $eq: Number(id) } } as any,
      populate: options.populate as any,
      limit: 1,
    });
    return matches[0] ?? null;
  }

  return null;
}

export async function requireOneByAnyId(
  strapi: Core.Strapi,
  uid: any,
  id: string,
  resourceName: string,
  options: { populate?: Populate } = {}
) {
  const document = await findOneByAnyId(strapi, uid, id, options);
  if (!document) {
    throw new NotFoundError(resourceName, id);
  }
  return document;
}

export function relationDocumentId(value: unknown): string | undefined {
  if (!value) {
    return undefined;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'object' && value !== null && 'documentId' in value) {
    return String((value as { documentId: string }).documentId);
  }

  return undefined;
}
