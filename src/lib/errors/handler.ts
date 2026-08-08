import { NextResponse } from 'next/server';
import { AppError } from './app-error';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

interface ApiSuccessResponse<T = unknown> {
  success: true;
  data: T;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse;

export function successResponse<T>(data: T, status = 200): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json({ success: true, data } as ApiSuccessResponse<T>, { status });
}

export function paginatedResponse<T>(
  data: T,
  pagination: { page: number; pageSize: number; total: number }
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      pagination: {
        ...pagination,
        totalPages: Math.ceil(pagination.total / pagination.pageSize),
      },
    } as ApiSuccessResponse<T>,
    { status: 200 }
  );
}

export function errorResponse(error: unknown): NextResponse<ApiErrorResponse> {
  // Known application error
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      } as ApiErrorResponse,
      { status: error.statusCode }
    );
  }

  // Zod validation error
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    (error as any).errors?.forEach((err: any) => {
      const path = err.path.join('.');
      if (!fieldErrors[path]) {
        fieldErrors[path] = [];
      }
      fieldErrors[path].push(err.message);
    });

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: { fields: fieldErrors },
        },
      } as ApiErrorResponse,
      { status: 400 }
    );
  }

  // Prisma known request error
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = (error.meta?.target as string[])?.join(', ') || 'field';
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'DUPLICATE_RESOURCE',
            message: `A record with this ${target} already exists`,
          },
        } as ApiErrorResponse,
        { status: 409 }
      );
    }

    if (error.code === 'P2025') {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'The requested resource was not found',
          },
        } as ApiErrorResponse,
        { status: 404 }
      );
    }
  }

  // Unknown error - don't expose details
  console.error('Unhandled error:', error);
  return NextResponse.json(
    {
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    } as ApiErrorResponse,
    { status: 500 }
  );
}

/**
 * Wraps an API route handler with error handling.
 * Usage: export const GET = apiHandler(async (req) => { ... });
 */
export function apiHandler(
  handler: (req: Request, context?: { params: Promise<Record<string, string>> }) => Promise<NextResponse>
) {
  return async (req: Request, context?: { params: Promise<Record<string, string>> }) => {
    try {
      return await handler(req, context);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
