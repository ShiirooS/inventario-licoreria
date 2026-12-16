import { AxiosError, type AxiosResponse } from 'axios';
import { toApiFailure } from './api-failure';

const failure = (status: number, message: unknown) =>
  new AxiosError('x', undefined, undefined, undefined, { status, data: { message } } as AxiosResponse);

describe('toApiFailure', () => {
  it('keeps status and message from the API', () => {
    expect(toApiFailure(failure(409, 'Insufficient stock'))).toMatchObject({ status: 409, message: 'Insufficient stock' });
  });

  it('joins validation messages', () => {
    expect(toApiFailure(failure(400, ['a', 'b'])).message).toBe('a. b');
  });

  it('reports status 0 when there is no response', () => {
    expect(toApiFailure(new Error('down')).status).toBe(0);
  });
});
