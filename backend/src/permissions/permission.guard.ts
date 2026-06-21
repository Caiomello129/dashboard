import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSION_KEY, PermissionRequirement } from './permission.decorator';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requirement = this.reflector.getAllAndOverride<PermissionRequirement>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requirement) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.sub;

    if (!userId) {
      throw new ForbiddenException('Usuario nao autenticado.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            permissions: {
              where: { module: requirement.module },
            },
          },
        },
      },
    });

    const permission = user?.role.permissions[0];
    const allowed =
      requirement.action === 'view'
        ? permission?.canView
        : requirement.action === 'create'
          ? permission?.canCreate
          : requirement.action === 'edit'
            ? permission?.canEdit
            : permission?.canDelete;

    if (!allowed) {
      throw new ForbiddenException('Voce nao tem permissao para acessar este modulo.');
    }

    return true;
  }
}
