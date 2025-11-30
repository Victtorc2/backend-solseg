import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { TurnosModule } from './modules/turnos/turnos.module';
import { TrazabilidadModule } from './modules/trazabilidad/trazabilidad.module';
import { IncidenciasModule } from './modules/incidencias/incidencias.module';
import { RondasModule } from './modules/rondas/rondas.module';
import { ReportesModule } from './modules/reportes-pdf/reportes-pdf.module';
import { NotificacionesModule } from './modules/notificaciones/notificaciones.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule,RondasModule,   ScheduleModule.forRoot(),],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 3306),
        username: config.get<string>('DB_USER', 'root'),
        password: config.get<string>('DB_PASS', '123456'),
        database: config.get<string>('DB_NAME', 'solseg'),
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),

    // 🔹 Módulos del sistema
    AuthModule,
    UsersModule,
    TurnosModule,
    TrazabilidadModule,
    IncidenciasModule,
    RondasModule, 
    ReportesModule,
    NotificacionesModule
  ],
})
export class AppModule {}

