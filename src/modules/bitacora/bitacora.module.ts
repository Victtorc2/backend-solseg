import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bitacora } from './entities/bitacora.entity';
import { BitacoraEvento } from './entities/bitacora-evento.entity';
import { BitacoraService } from './bitacora.service';
import { BitacoraController } from './bitacora.controller';
import { UsersModule } from '../users/users.module'; // 👈 IMPORTANTE
import { User } from '../users/entities/user.entity';
@Module({
  imports: [TypeOrmModule.forFeature([Bitacora, BitacoraEvento,User ]), UsersModule],
  controllers: [BitacoraController],
  providers: [BitacoraService],
  exports: [BitacoraService],
})
export class BitacoraModule {}
