import axios, { type AxiosInstance } from 'axios';

/** Server side only: used by the API routes to call NestJS with the caller's token. */
export const createBackendClient = (accessToken?: string): AxiosInstance => {
  const client = axios.create({
    baseURL: process.env.API_URL ?? 'http://localhost:3333/api',
    timeout: 10_000,
    validateStatus: () => true,
  });
  client.interceptors.request.use((config) => {
    if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
    return config;
  });
  return client;
};
