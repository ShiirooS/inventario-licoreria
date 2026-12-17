import { AxiosError, type AxiosResponse } from 'axios';
import { toApiFailure } from './api-failure';

const failure = (status: number, message: unknown) =>
  new AxiosError('x', undefined, undefined, undefined, { status, data: { message } } as AxiosResponse);

describe('toApiFailure', () => {
  it('shows known API errors in Spanish and keeps the status', () => {
    expect(toApiFailure(failure(409, 'Insufficient stock: 3 available, 5 requested'))).toMatchObject({
      status: 409,
      message: 'Stock insuficiente: hay 3 y se pidieron 5',
    });
  });

  it('joins validation messages', () => {
    expect(toApiFailure(failure(400, ['a', 'b'])).message).toBe('a. b');
  });

  it('reports status 0 when there is no response', () => {
    expect(toApiFailure(new Error('down')).status).toBe(0);
  });
});
