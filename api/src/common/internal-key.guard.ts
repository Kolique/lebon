import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class InternalKeyGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>();
    const key = req.headers['x-internal-key'];
    const expected = process.env.INTERNAL_API_KEY ?? '';
    if (!expected || key !== expected) throw new UnauthorizedException('bad internal key');
    return true;
  }
}
