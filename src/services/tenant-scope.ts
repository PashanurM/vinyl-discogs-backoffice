import { TenantScopeError } from './errors';
import { relationDocumentId } from './documents';

export function getTenantDocumentId(entity: { tenant?: unknown }): string | undefined {
  return relationDocumentId(entity.tenant);
}

export function assertTenantScope(
  entity: { tenant?: unknown },
  requestedTenantId?: string
): string {
  const entityTenantId = getTenantDocumentId(entity);
  if (!entityTenantId) {
    throw new TenantScopeError('Resource is not attached to a tenant');
  }

  if (requestedTenantId && requestedTenantId !== entityTenantId) {
    throw new TenantScopeError();
  }

  return entityTenantId;
}

export function isActiveTenant(tenant: { status?: string } | null | undefined): boolean {
  return tenant?.status === 'active';
}
