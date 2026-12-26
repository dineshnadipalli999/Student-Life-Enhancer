import { BadRequestException, Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { CreateVideoDto } from "./dto/create-video.dto";
import { VideosService } from "./videos.service";
@Controller("videos")
export class VideosController {
  constructor(private readonly service: VideosService) {}
  @Get() list(@Query("subject") subject?: string, @Query("topic") topic?: string, @Headers("x-user-id") userId?: string) { return this.service.list(subject, topic, userId); }
  @Get("admin") adminList(@Headers("x-user-id") userId?: string) { return this.service.adminList(userId); }
  @Post("admin")
  @UseInterceptors(FileInterceptor("file"))
  create(@Headers("x-user-id") userId: string | undefined, @Body() dto: CreateVideoDto, @UploadedFile() file?: { originalname: string; buffer: Buffer; mimetype: string }) {
    if (!dto.url?.trim() && !file?.buffer?.length) throw new BadRequestException("Provide a video URL or upload a video file");
    return this.service.create(userId, dto, file);
  }
  @Patch("admin/:id") update(@Param("id") id: string, @Headers("x-user-id") userId: string | undefined, @Body() dto: Partial<CreateVideoDto>) { return this.service.update(id, userId, dto); }
  @Delete("admin/:id") remove(@Param("id") id: string, @Headers("x-user-id") userId?: string) { return this.service.remove(id, userId); }
  @Patch(":id/progress") progress(@Param("id") id: string, @Headers("x-user-id") userId: string | undefined, @Body("completed") completed: boolean) { return this.service.progress(id, userId, completed); }
}
