import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { BitacoraService } from './bitacora.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CreateBitacoraDto } from './dto/create-bitacora.dto';
import { FilterBitacoraDto } from './dto/filter-bitacora.dto';
import { TipoEvento } from './enums/tipo-evento.enum';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/bitacora')
export class BitacoraController {
  constructor(private readonly service: BitacoraService) {}

  /** 🟢 Crear una nueva bitácora */
  @Roles('SUPERVISOR', 'OPERADOR')
  @Post()
  crear(@Body() dto: CreateBitacoraDto) {
    return this.service.crear(dto);
  }

  /** 🟡 Registrar evento dentro de una bitácora */
  @Roles('SUPERVISOR', 'OPERADOR')
  @Post(':id/evento')
  registrarEvento(
    @Param('id') bitacoraId: string,
    @Body() body: { tipo: TipoEvento; detalle: string; operadorId: string },
  ) {
    return this.service.registrarEvento({
      bitacoraId,
      tipo: body.tipo,
      detalle: body.detalle,
      operadorId: body.operadorId,
    });
  }

  /** 🔵 Listar eventos */
  @Roles('SUPERVISOR', 'OPERADOR')
  @Get()
  listar(@Query() filtro: FilterBitacoraDto) {
    return this.service.listar(filtro);
  }

  /** 🟣 Detalle de una bitácora con sus eventos */
  @Roles('SUPERVISOR', 'OPERADOR')
  @Get(':id')
  detalle(@Param('id') id: string) {
    return this.service.detalle(id);
  }
}
