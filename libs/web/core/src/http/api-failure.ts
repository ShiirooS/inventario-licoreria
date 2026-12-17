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

const translations: [RegExp, string][] = [
  [/^Insufficient stock: (\d+) available, (\d+) requested$/, 'Stock insuficiente: hay $1 y se pidieron $2'],
  [/^Barcode already exists$/, 'Ya existe un producto con ese código de barras'],
  [/^Product not found$/, 'El producto no existe o está inactivo'],
  [/^module\.\w+ is turned off$/, 'Este módulo está apagado por ahora'],
];

const toSpanish = (message: string): string => {
  const match = translations.find(([pattern]) => pattern.test(message));
  return match ? message.replace(match[0], match[1]) : message;
};

/** Turns any Axios error into an ApiFailure. Status 0 means the server never answered. */
export const toApiFailure = (error: unknown): ApiFailure => {
  if (!isAxiosError<ApiError>(error) || !error.response) return new ApiFailure(0, 'Sin conexión con el servidor');
  const { status, data } = error.response;
  const message = Array.isArray(data?.message) ? data.message.join('. ') : data?.message;
  return new ApiFailure(status, toSpanish(message ?? 'Error inesperado'));
};
