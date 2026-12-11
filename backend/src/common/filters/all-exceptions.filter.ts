import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

interface ErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  timestamp: string;
  path: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const httpContext = host.switchToHttp();
    const response = httpContext.getResponse<Response>();
    const request = httpContext.getRequest<Request>();

    const errorResponse = this.buildErrorResponse(exception, request.url);

    if (errorResponse.error.code === 'INTERNAL_SERVER_ERROR') {
      this.logger.error(
        `Unhandled error on ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(this.getStatusCode(exception)).json(errorResponse);
  }

  private getStatusCode(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }

    if (exception instanceof QueryFailedError) {
      return this.getDatabaseErrorStatus(exception);
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private buildErrorResponse(exception: unknown, path: string): ErrorBody {
    if (exception instanceof HttpException) {
      return this.buildHttpExceptionResponse(exception, path);
    }

    if (exception instanceof QueryFailedError) {
      return this.buildDatabaseExceptionResponse(exception, path);
    }

    return {
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Something went wrong. Please try again in a moment.',
      },
      timestamp: new Date().toISOString(),
      path,
    };
  }

  private buildHttpExceptionResponse(
    exception: HttpException,
    path: string,
  ): ErrorBody {
    const status = exception.getStatus();
    const exceptionBody = exception.getResponse();
    let message = exception.message;
    let details: unknown;

    if (typeof exceptionBody === 'object' && exceptionBody !== null) {
      const body = exceptionBody as Record<string, unknown>;
      const bodyMessage = body.message;

      if (Array.isArray(bodyMessage)) {
        message = 'Please check the submitted fields and try again.';
        details = bodyMessage;
      } else if (typeof bodyMessage === 'string') {
        message = bodyMessage;
      }
    }

    if (status === HttpStatus.TOO_MANY_REQUESTS) {
      message =
        'Too many requests. Please slow down and try again shortly.';
    }

    return {
      success: false,
      error: {
        code: this.codeForStatus(status),
        message,
        details,
      },
      timestamp: new Date().toISOString(),
      path,
    };
  }

  private buildDatabaseExceptionResponse(
    exception: QueryFailedError,
    path: string,
  ): ErrorBody {
    const driverError = exception.driverError as
      | { code?: string }
      | undefined;
    const databaseCode = driverError?.code;
    const status = this.getDatabaseErrorStatus(exception);
    let message = 'The requested database operation could not be completed.';

    if (databaseCode === '23505') {
      message = 'A record with these details already exists.';
    }

    if (databaseCode === '23503') {
      message = 'The referenced record does not exist.';
    }

    return {
      success: false,
      error: {
        code: this.codeForStatus(status),
        message,
      },
      timestamp: new Date().toISOString(),
      path,
    };
  }

  private getDatabaseErrorStatus(exception: QueryFailedError): number {
    const driverError = exception.driverError as
      | { code?: string }
      | undefined;
    const databaseCode = driverError?.code;

    if (databaseCode === '23505') {
      return HttpStatus.CONFLICT;
    }

    if (databaseCode === '23503' || databaseCode === '22P02') {
      return HttpStatus.BAD_REQUEST;
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private codeForStatus(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'BAD_REQUEST';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return 'UNPROCESSABLE_ENTITY';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'RATE_LIMITED';
      default:
        return status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_FAILED';
    }
  }
}
