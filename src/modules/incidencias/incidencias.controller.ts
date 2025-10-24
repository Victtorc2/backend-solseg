// src/modules/incidencias/incidencias.controller.ts
import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  Req,
  UploadedFiles,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { IncidenciasService } from './incidencias.service';
import { CreateIncidenciaDto } from './dto/create-incidencia.dto';
import { UpdateIncidenciaDto } from './dto/update-incidencia.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { FilesInterceptor } from '@nestjs/platform-express';
import { plainToInstance } from 'class-transformer';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/incidencias')
export class IncidenciasController {
  constructor(private readonly service: IncidenciasService) {}

  @Roles('OPERADOR', 'SUPERVISOR')
  @Post()
  @UseInterceptors(FilesInterceptor('files'))
  async crear(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() dto: CreateIncidenciaDto,
    @Req() req: any,
  ) {
    return this.service.crearIncidencia(dto, req.user, files);
  }

  // 📄 Listar incidencias
  @Roles('OPERADOR', 'SUPERVISOR')
  @Get()
  async listar(@Req() req: any) {
    return this.service.listar(req.user);
  }

  // 🔍 Detalle de incidencia
  @Roles('OPERADOR', 'SUPERVISOR')
  @Get(':id')
  async detalle(@Param('id') id: string, @Req() req: any) {
    return this.service.detalle(id, req.user);
  }

  // ✏️ Editar incidencia
  @Roles('OPERADOR', 'SUPERVISOR')
  @Patch(':id')
  async editar(
    @Param('id') id: string,
    @Body() dto: UpdateIncidenciaDto,
    @Req() req: any,
  ) {
    return this.service.editar(id, req.user, dto);
  }

  // 🖼️ Subir evidencias adicionales
  @Roles('OPERADOR', 'SUPERVISOR')
  @Post(':id/evidencias')
  @UseInterceptors(FilesInterceptor('files'))
  async subirEvidencias(
    @Param('id') id: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files?.length)
      throw new BadRequestException('No se subió ningún archivo');
    return this.service.subirEvidencias(id, files);
  }
}
