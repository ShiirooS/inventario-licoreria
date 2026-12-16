import axios from 'axios';
import { toApiFailure } from './api-failure';

/** Used by queries in the browser. Talks only to the Next.js proxy; cookies carry the session. */
export const browserClient = axios.create({ baseURL: '/api' });

browserClient.interceptors.response.use(undefined, (error: unknown) => Promise.reject(toApiFailure(error)));
