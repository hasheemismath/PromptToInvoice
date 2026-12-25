export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiFieldError {
  path: string;
  message: string;
}

export interface ApiFailure {
  success: false;
  message: string;
  /** Machine-readable reason, e.g. "PLAN_LIMIT". */
  code?: string;
  errors?: ApiFieldError[];
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
