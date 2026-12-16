/** Amounts are always integer cents (USD/PAB). Dates travel as ISO-8601 strings. */
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error?: string;
}
