export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status = 400, code = 'APP_ERROR', details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(`${resource} not found: ${id}`, 404, 'NOT_FOUND');
  }
}

export class TenantScopeError extends AppError {
  constructor(message = 'Resource does not belong to the requested tenant') {
    super(message, 403, 'TENANT_SCOPE');
  }
}

export class CompletenessError extends AppError {
  constructor(errors: string[]) {
    super('Discogs listing payload is incomplete', 422, 'INCOMPLETE_LISTING', { errors });
  }
}
