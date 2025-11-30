import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  Patch,
  Param,
  UploadedFiles,
  UseInterceptors,
  Get,
  Query,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { RondasService } from './rondas.service';
import { CreateRondaDto } from './dto/create-ronda.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { FilesInterceptor } from '@nestjs/platform-express';
import { PaginationDto } from './dto/pagination.dto';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/rondas')
export class RondasController {
  constructor(private readonly service: RondasService) {}

  // ==============================================================
  // 🟢 CREAR RONDA (Operador o Supervisor)
  // ==============================================================
  @Roles('OPERADOR', 'SUPERVISOR')
  @Post()
  async iniciarRonda(@Body() dto: CreateRondaDto, @Req() req: any) {
    const usuarioId = req.user?.id;
    const usuarioNombre = req.user?.nombre ?? req.user?.username ?? 'usuario';
    const rol = req.user?.role;

    // Si es supervisor, se registrará como supervisorId también
    return this.service.crearRonda(dto, usuarioId, usuarioNombre, rol);
  }
 
  // ==============================================================
  // 🟡 FINALIZAR RONDA (Operador o Supervisor)
  // ==============================================================
  @Roles('OPERADOR', 'SUPERVISOR')
  @Patch(':id/finalizar')
  async finalizar(@Param('id') id: string, @Req() req: any, @Body() body: any) {
    const usuarioId = req.user.id;
    const rol = req.user.role;
    return this.service.finalizarRonda(id, usuarioId, body.ubicacionFin, rol);
  }

  // ==============================================================
  // 🔵 AGREGAR OCURRENCIA (Operador o Supervisor)
  // ==============================================================
  @Roles('OPERADOR', 'SUPERVISOR')
  @Post(':id/ocurrencias')
  async agregarOcurrencia(@Param('id') id: string, @Body() dto: any, @Req() req: any) {
    const usuarioId = req.user.id;
    const rol = req.user.role;
    return this.service.agregarOcurrencia(id, dto, usuarioId, rol);
  }

  // ==============================================================
  // 📸 SUBIR FOTOS (Operador o Supervisor)
  // ==============================================================
  @Roles('OPERADOR', 'SUPERVISOR')
  @Post(':id/fotos')
  @UseInterceptors(FilesInterceptor('files'))
  async subirFotos(@Param('id') id: string, @UploadedFiles() files: Express.Multer.File[], @Req() req: any) {
    if (!files?.length) throw new BadRequestException('No se subió ningún archivo');
    const usuarioId = req.user.id;
    const rol = req.user.role;
    return this.service.subirFotos(id, files, usuarioId, rol);
  }

  // ==============================================================
  // 📋 VER SUS RONDAS (Operador o Supervisor)
  // ==============================================================
  @Roles('OPERADOR', 'SUPERVISOR')
  @Get('mis-rondas')
  async misRondas(@Query() query: PaginationDto, @Req() req: any) {
    const usuarioId = req.user.id;
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    return this.service.getResumenHistorial(usuarioId, page, limit);
  }

  // ==============================================================
  // 🔍 DETALLE DE RONDA (Operador, Supervisor o Admin)
  // ==============================================================
  @Roles('OPERADOR', 'SUPERVISOR', 'ADMIN')
  @Get(':id')
  async detalle(@Param('id') id: string, @Req() req: any) {
    const usuarioId = req.user.id;
    const isSupervisor = ['SUPERVISOR', 'ADMIN'].includes(req.user.role);
    return this.service.getRondaDetalle(id, usuarioId, isSupervisor);
  }

  // ==============================================================
  // 📥 DESCARGAR FOTO (Solo Supervisor o Admin)
  // ==============================================================
  @Roles('SUPERVISOR', 'ADMIN')
  @Get(':rondaId/fotos/:fotoId/download')
  async descargarFoto(
    @Param('rondaId') rondaId: string,
    @Param('fotoId') fotoId: string,
    @Req() req: any,
    @Res() res: Response,
  ) {
    const filePath = await this.service.descargarFoto(rondaId, fotoId, req.user.role);
    const stat = fs.statSync(filePath);

    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Length': stat.size,
      'Content-Disposition': `attachment; filename="${path.basename(filePath)}"`,
    });

    fs.createReadStream(filePath).pipe(res);
  }
}
