import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) return true; // No hay restricción de roles

    const { user } = context.switchToHttp().getRequest();

    // Si el usuario es SUPERVISOR, puede acceder a TODO
    if (user.rol === 'SUPERVISOR') return true;

    // Si no, solo puede acceder si su rol está dentro de los requeridos
    return requiredRoles.includes(user.rol);
  }
}
