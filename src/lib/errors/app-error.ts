export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INSUFFICIENT_STOCK'
  | 'INVALID_STATUS_TRANSITION'
  | 'DUPLICATE_RESOURCE'
  | 'INTERNAL_SERVER_ERROR';

const errorStatusMap: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INSUFFICIENT_STOCK: 422,
  INVALID_STATUS_TRANSITION: 422,
  DUPLICATE_RESOURCE: 409,
  INTERNAL_SERVER_ERROR: 500,
};

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    message: string,
    statusCode?: number,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode ?? errorStatusMap[code] ?? 500;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('VALIDATION_ERROR', message, 400, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(entity: string, id?: string) {
    super(
      'NOT_FOUND',
      id ? `${entity} with ID ${id} not found` : `${entity} not found`,
      404
    );
    this.name = 'NotFoundError';
  }
}

export class InsufficientStockError extends AppError {
  constructor(productName: string, available: number, requested: number) {
    super(
      'INSUFFICIENT_STOCK',
      `Insufficient stock for ${productName}. Available: ${available}, Requested: ${requested}`,
      422,
      { productName, available, requested }
    );
    this.name = 'InsufficientStockError';
  }
}

export class InvalidStatusTransitionError extends AppError {
  constructor(entity: string, from: string, to: string) {
    super(
      'INVALID_STATUS_TRANSITION',
      `Cannot transition ${entity} from ${from} to ${to}`,
      422,
      { entity, from, to }
    );
    this.name = 'InvalidStatusTransitionError';
  }
}

export class DuplicateResourceError extends AppError {
  constructor(entity: string, field: string, value: string) {
    super(
      'DUPLICATE_RESOURCE',
      `${entity} with ${field} "${value}" already exists`,
      409,
      { entity, field, value }
    );
    this.name = 'DuplicateResourceError';
  }
}
