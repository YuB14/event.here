/** Kode kesalahan sesuai docs/08-api-specification.md. */
const statuses = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  DEMO_READ_ONLY: 403,
  NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  SOLD_OUT: 409,
  SALES_CLOSED: 409,
  LIMIT_EXCEEDED: 409,
  INVALID_STATE: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  PAYMENT_UNAVAILABLE: 503,
} as const;

export type ErrorCode = keyof typeof statuses;

/** Kesalahan yang aman ditampilkan ke pengguna. */
export class AppError extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.status = statuses[code];
  }
}
