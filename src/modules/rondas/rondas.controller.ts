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
    import path from 'path';

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Controller('api/rondas')
    export class RondasController {
    constructor(private readonly service: RondasService) {}

    // 🔐 Solo los operadores pueden iniciar/finalizar rondas
@Roles('OPERADOR')
@Post()
async iniciarRonda(@Body() dto: CreateRondaDto, @Req() req: any) {
  console.log('📥 Petición recibida para iniciar ronda:', dto);
  const operadorId = req.user?.id;
  const operadorNombre = req.user?.nombre ?? req.user?.username ?? 'operador';
  return this.service.crearRonda(dto, operadorId, operadorNombre);
}


@Roles('OPERADOR')
@Patch(':id/finalizar')
async finalizar(@Param('id') id: string, @Req() req: any, @Body() body: any) {
  const operadorId = req.user.id;
  return this.service.finalizarRonda(id, operadorId, body.ubicacionFin);
}

// 🔐 Solo el operador puede agregar ocurrencias y subir fotos
@Roles('OPERADOR')
@Post(':id/ocurrencias')
async agregarOcurrencia(@Param('id') id: string, @Body() dto: any, @Req() req: any) {
  return this.service.agregarOcurrencia(id, dto);
}

@Roles('OPERADOR')
@Post(':id/fotos')
@UseInterceptors(FilesInterceptor('files'))
async subirFotos(@Param('id') id: string, @UploadedFiles() files: Express.Multer.File[]) {
  if (!files?.length) throw new BadRequestException('No se subió ningún archivo');
  return this.service.subirFotos(id, files);
}

// 🔐 Operador puede ver sus rondas
@Roles('OPERADOR')
@Get('mis-rondas')
async misRondas(@Query() query: PaginationDto, @Req() req: any) {
  const operadorId = req.user.id;
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  return this.service.getResumenHistorial(operadorId, page, limit);
}

// 🔐 Supervisor o admin puede ver detalles de cualquier ronda
@Roles('OPERADOR', 'SUPERVISOR', 'ADMIN')
@Get(':id')
async detalle(@Param('id') id: string, @Req() req: any) {
  const operadorId = req.user.id;
  const isSupervisor = ['SUPERVISOR', 'ADMIN'].includes(req.user.role);
  return this.service.getRondaDetalle(id, operadorId, isSupervisor);
}

// 🔐 Solo supervisor o admin puede descargar fotos
@Roles('SUPERVISOR')
@Get(':rondaId/fotos/:fotoId/download')
async descargarFoto(@Param('rondaId') rondaId: string, @Param('fotoId') fotoId: string, @Req() req: any, @Res() res: Response) {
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
