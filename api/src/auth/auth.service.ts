import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from './user.entity';

export interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  async signup(email: string, password: string): Promise<{ token: string; user: Pick<User, 'id' | 'email'> }> {
    const normalized = email.toLowerCase().trim();
    const existing = await this.users.findOne({ where: { email: normalized } });
    if (existing) throw new ConflictException('Email déjà utilisé');
    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.users.create({ email: normalized, passwordHash });
    await this.users.save(user);
    return this.issueToken(user);
  }

  async login(email: string, password: string): Promise<{ token: string; user: Pick<User, 'id' | 'email'> }> {
    const user = await this.users.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) throw new UnauthorizedException('Identifiants invalides');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Identifiants invalides');
    return this.issueToken(user);
  }

  async findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  private issueToken(user: User): { token: string; user: Pick<User, 'id' | 'email'> } {
    const payload: JwtPayload = { sub: user.id, email: user.email };
    const token = this.jwt.sign(payload);
    return { token, user: { id: user.id, email: user.email } };
  }
}
