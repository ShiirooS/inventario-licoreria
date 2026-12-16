import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hashSync } from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import type { AuthTokens, SessionUser } from '@licoreria/contracts/auth';
import type { User } from '@prisma/client';
import { RedisService } from '../../kernel/redis.service';
import { AuthRepository } from './auth.repository';
import type { LoginDto } from './auth.dto';

const INVALID_LOGIN = 'Invalid username or password';
const INVALID_REFRESH = 'Invalid or expired refresh token';
const DEFAULT_REFRESH_TTL_SECONDS = 604_800;
/** Compared on unknown users so that they take as long as a real password check. */
const DUMMY_HASH = hashSync('dummy-password-never-used', 10);

const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');
const refreshKey = (token: string): string => `refresh:${hashToken(token)}`;

@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
  ) {}

  async login({ username, password }: LoginDto): Promise<AuthTokens> {
    const user = await this.repository.findByUsername(username);
    const matches = await compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !user.active || !matches) throw new UnauthorizedException(INVALID_LOGIN);
    return this.issueTokens(user);
  }

  /** Each refresh token works once: GETDEL consumes it, and the new pair replaces it. */
  async refresh(refreshToken: string): Promise<AuthTokens> {
    const userId = await this.redis.client.getdel(refreshKey(refreshToken));
    if (!userId) throw new UnauthorizedException(INVALID_REFRESH);
    const user = await this.repository.findById(userId);
    if (!user || !user.active) throw new UnauthorizedException(INVALID_REFRESH);
    return this.issueTokens(user);
  }

  async logout(refreshToken: string): Promise<void> {
    await this.redis.client.del(refreshKey(refreshToken));
  }

  private async issueTokens(user: User): Promise<AuthTokens> {
    const session = toSessionUser(user);
    const accessToken = await this.jwt.signAsync({ ...session });
    const refreshToken = randomBytes(32).toString('hex');
    const ttl = Number(process.env.REFRESH_TOKEN_TTL_SECONDS ?? DEFAULT_REFRESH_TTL_SECONDS);
    await this.redis.client.set(refreshKey(refreshToken), user.id, 'EX', ttl);
    return { accessToken, refreshToken, user: session };
  }
}

export const toSessionUser = ({ id, username, fullName, role }: User): SessionUser => ({
  id,
  username,
  fullName,
  role,
});
