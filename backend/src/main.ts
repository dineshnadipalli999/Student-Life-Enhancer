import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { ConfigService } from "@nestjs/config";
import { AppModule } from "./app.module";
import { join } from "node:path";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  app.enableCors({
    origin: config.get<string>("FRONTEND_URL") || "http://localhost:3010",
    credentials: true,
  });
  app.setGlobalPrefix("api");
  app.useStaticAssets(join(__dirname, "..", "uploads"), { prefix: "/uploads" });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(config.get<number>("PORT") || 5000);
}
bootstrap();