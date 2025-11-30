import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async validarUsuario(dni: string, pass1: string, pass2: string): Promise<User> {
    const user = await this.usersService.findByDni(dni);
    if (!user) throw new UnauthorizedException('Usuario no encontrado');

    const valid1 = await bcrypt.compare(pass1, user.password1);
    const valid2 = await bcrypt.compare(pass2, user.password2);

    if (!valid1 || !valid2)
      throw new UnauthorizedException('Credenciales inválidas');

    if (!user.activo)
      throw new UnauthorizedException('Usuario inactivo');

    return user;
  }

  async login(dto: LoginDto) {
    const user = await this.validarUsuario(dto.dni, dto.password1, dto.password2);

    const payload = { sub: user.id, rol: user.rol };
    const token = this.jwt.sign(payload);

    return {
      message: 'Login exitoso',
      token, // ✅ aquí el cambio clave
      user: {
        id: user.id,
        nombre: user.nombre,
        dni: user.dni,
        rol: user.rol,
      },
    };
  }
}
