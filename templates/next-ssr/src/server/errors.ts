export type ErrorCode = 'INVALID_INPUT' | 'NOT_FOUND' | 'CONFLICT';

/** A failure the caller can act on. `http/errors.ts` decides its HTTP status. */
export class AppError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}
