import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  async findByDni(dni: string): Promise<User | null> {
    return this.repo.findOne({ where: { dni } });
  }

  async findOne(id: number): Promise<User> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    return user;
  }

  async create(user: Partial<User>): Promise<User> {
    const nuevo = this.repo.create(user);
    return this.repo.save(nuevo);
  }

  async buscarPorRol(rol: 'OPERADOR' | 'SUPERVISOR'): Promise<User[]> {
  return this.repo.find({ where: { rol, activo: true } });
}


  async findAll(): Promise<User[]> {
    return this.repo.find();
  }
}
