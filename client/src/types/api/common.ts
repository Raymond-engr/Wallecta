export type Money = string; // e.g. "142500.00". Never do arithmetic on this. Format for display only.

export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiFailure {
  success: false;
  message: string;
  error: {
    code: string;
    details?: ApiErrorDetail[];
  };
}
