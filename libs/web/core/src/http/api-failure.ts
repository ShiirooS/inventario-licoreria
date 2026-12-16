import { isAxiosError } from 'axios';
import type { ApiError } from '@licoreria/contracts/common';

export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiFailure';
  }
}

/** Turns any Axios error into an ApiFailure. Status 0 means the server never answered. */
export const toApiFailure = (error: unknown): ApiFailure => {
  if (!isAxiosError<ApiError>(error) || !error.response) return new ApiFailure(0, 'Sin conexión con el servidor');
  const { status, data } = error.response;
  const message = Array.isArray(data?.message) ? data.message.join('. ') : data?.message;
  return new ApiFailure(status, message ?? 'Error inesperado');
};
