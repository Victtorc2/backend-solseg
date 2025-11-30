import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ClassSerializerInterceptor } from '@nestjs/common';

// 🔹 Importa el adapter de socket.io
import { IoAdapter } from '@nestjs/platform-socket.io';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });

  // 🔹 Habilita el adapter de socket.io
  app.useWebSocketAdapter(new IoAdapter(app));

  const port = process.env.PORT ?? 3000;
await app.listen(port, '0.0.0.0');

  console.log(`🚀 Servidor corriendo en: http://localhost:${port}`);
  console.log(`📂 Archivos estáticos: http://localhost:${port}/uploads`);
  console.log(`🛰️ WebSocket activo en: ws://localhost:${port}`);
}

bootstrap();
