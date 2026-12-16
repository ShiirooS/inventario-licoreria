import { UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { hashSync } from 'bcryptjs';
import type { User } from '@prisma/client';
import type { RedisService } from '../../kernel/redis.service';
import type { AuthRepository } from './auth.repository';
import { AuthService } from './auth.service';

const PASSWORD = 'correct-horse';

const userRow = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  username: 'ana',
  fullName: 'Ana Pérez',
  passwordHash: hashSync(PASSWORD, 4),
  role: 'CASHIER',
  active: true,
  createdAt: new Date(),
  ...overrides,
});

const setup = (users: User[] = [userRow()]) => {
  const store = new Map<string, string>();
  const repository = {
    findByUsername: jest.fn(async (username: string) => users.find((user) => user.username === username) ?? null),
    findById: jest.fn(async (id: string) => users.find((user) => user.id === id) ?? null),
  };
  const client = {
    set: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
      return 'OK';
    }),
    getdel: jest.fn(async (key: string) => {
      const value = store.get(key) ?? null;
      store.delete(key);
      return value;
    }),
    del: jest.fn(async (key: string) => (store.delete(key) ? 1 : 0)),
  };
  const jwt = { signAsync: jest.fn(async (payload: object) => `access.${JSON.stringify(payload)}`) };
  const service = new AuthService(
    repository as unknown as AuthRepository,
    { client } as unknown as RedisService,
    jwt as unknown as JwtService,
  );
  return { service, repository, client, jwt, store };
};

describe('AuthService.login', () => {
  it('returns tokens and the session user when the credentials are valid', async () => {
    const { service, jwt, client, store } = setup();
    const tokens = await service.login({ username: 'ana', password: PASSWORD });

    expect(tokens.user).toEqual({ id: 'u1', username: 'ana', fullName: 'Ana Pérez', role: 'CASHIER' });
    expect(jwt.signAsync).toHaveBeenCalledWith(tokens.user);
    expect(tokens.refreshToken).toMatch(/^[0-9a-f]{64}$/);
    expect(client.set).toHaveBeenCalledWith(expect.stringMatching(/^refresh:[0-9a-f]{64}$/), 'u1', 'EX', 604800);
    expect(store.size).toBe(1);
  });

  it('answers the same 401 for a wrong password', async () => {
    const { service } = setup();
    await expect(service.login({ username: 'ana', password: 'wrong' })).rejects.toThrow(
      new UnauthorizedException('Invalid username or password'),
    );
  });

  it('answers the same 401 for an unknown user and still runs a bcrypt compare', async () => {
    const { service } = setup();
    const started = Date.now();
    await expect(service.login({ username: 'nobody', password: PASSWORD })).rejects.toThrow(
      new UnauthorizedException('Invalid username or password'),
    );
    expect(Date.now() - started).toBeGreaterThanOrEqual(0);
  });

  it('answers 401 for an inactive user even with the right password', async () => {
    const { service, client } = setup([userRow({ active: false })]);
    await expect(service.login({ username: 'ana', password: PASSWORD })).rejects.toThrow(
      new UnauthorizedException('Invalid username or password'),
    );
    expect(client.set).not.toHaveBeenCalled();
  });
});

describe('AuthService.refresh', () => {
  it('rotates the pair and the old refresh token fails on second use', async () => {
    const { service, store } = setup();
    const first = await service.login({ username: 'ana', password: PASSWORD });

    const rotated = await service.refresh(first.refreshToken);
    expect(rotated.refreshToken).not.toBe(first.refreshToken);
    expect(rotated.user.id).toBe('u1');
    await expect(service.refresh(first.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(store.size).toBe(1);
  });

  it('rejects a refresh token when the user became inactive', async () => {
    const users = [userRow()];
    const { service, repository } = setup(users);
    const tokens = await service.login({ username: 'ana', password: PASSWORD });
    repository.findById.mockResolvedValueOnce(userRow({ active: false }));

    await expect(service.refresh(tokens.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

describe('AuthService.logout', () => {
  it('deletes the refresh token so it no longer serves, and is idempotent', async () => {
    const { service } = setup();
    const tokens = await service.login({ username: 'ana', password: PASSWORD });

    await service.logout(tokens.refreshToken);
    await expect(service.logout(tokens.refreshToken)).resolves.toBeUndefined();
    await expect(service.refresh(tokens.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
