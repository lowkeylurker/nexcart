import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'

import { AppModule } from './app.module'

import { corsOptions } from '~/config/cors.config'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    abortOnError: false,
    logger: ['log', 'error', 'warn', 'debug', 'verbose']
  })

  app.use(helmet())

  app.enableCors(corsOptions)

  app.use(cookieParser())

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))

  const config = new DocumentBuilder()
    .setTitle('FoodReel/Commerce API')
    .setDescription('Strict DDD E-commerce API')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter Clerk JWT token',
        in: 'header'
      },
      'BearerAuth'
    )
    .build()
  const documentFactory = () => SwaggerModule.createDocument(app, config)
  SwaggerModule.setup('api/doc', app, documentFactory)

  await app.listen(process.env.PORT ?? 3000)
}
bootstrap()
