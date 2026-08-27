import { useFetchClient } from '@strapi/strapi/admin';

export type Doc = Record<string, unknown> & {
  documentId: string;
  id?: number;
};

type ListResponse = {
  results?: Doc[];
  data?: Doc[];
};

export function relationId(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'documentId' in value) {
    return String((value as { documentId: string }).documentId);
  }
  return '';
}

export function relationLabel(value: unknown, keys: string[]): string {
  if (!value || typeof value !== 'object') return '—';
  const row = value as Record<string, unknown>;
  for (const key of keys) {
    if (row[key]) return String(row[key]);
  }
  return relationId(value) || '—';
}

export function useDeskApi() {
  const client = useFetchClient();

  const path = (uid: string, documentId?: string) =>
    documentId
      ? `/content-manager/collection-types/${uid}/${documentId}`
      : `/content-manager/collection-types/${uid}`;

  async function list(uid: string, populate?: string) {
    const query = populate
      ? `?page=1&pageSize=100&populate=${encodeURIComponent(populate)}`
      : '?page=1&pageSize=100';
    const { data } = await client.get<ListResponse>(`${path(uid)}${query}`);
    return data.results ?? data.data ?? [];
  }

  async function create(uid: string, body: Record<string, unknown>) {
    const { data } = await client.post<Doc>(path(uid), body);
    return data;
  }

  async function update(uid: string, documentId: string, body: Record<string, unknown>) {
    const { data } = await client.put<Doc>(path(uid, documentId), body);
    return data;
  }

  async function remove(uid: string, documentId: string) {
    await client.del(path(uid, documentId));
  }

  return { list, create, update, remove };
}
