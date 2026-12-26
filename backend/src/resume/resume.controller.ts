import { BadRequestException, Body, Controller, Delete, Get, Headers, Param, Patch, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ResumeService } from "./resume.service";
import { SaveResumeDto } from "./dto/save-resume.dto";

@Controller("resume")
export class ResumeController {
  constructor(private readonly service: ResumeService) {}
  @Get(":userId/latest")
  latest(@Param("userId") userId: string) { return this.service.latest(userId); }

  @Get(":userId")
  list(@Param("userId") userId: string, @Headers("x-user-id") requesterId?: string) { return this.service.list(userId, requesterId); }

  @Post(":userId")
  create(@Param("userId") userId: string, @Headers("x-user-id") requesterId: string | undefined, @Body() dto: SaveResumeDto) {
    return this.service.create(userId, requesterId, dto);
  }

  @Patch(":userId/:id")
  update(@Param("userId") userId: string, @Param("id") id: string, @Headers("x-user-id") requesterId: string | undefined, @Body() dto: SaveResumeDto) {
    return this.service.update(userId, id, requesterId, dto);
  }

  @Post(":userId/:id/copy")
  copy(@Param("userId") userId: string, @Param("id") id: string, @Headers("x-user-id") requesterId: string | undefined) {
    return this.service.copy(userId, id, requesterId);
  }

  @Delete(":userId/:id")
  remove(@Param("userId") userId: string, @Param("id") id: string, @Headers("x-user-id") requesterId?: string) {
    return this.service.remove(userId, id, requesterId);
  }

  @Post(":userId/analyze")
  @UseInterceptors(FileInterceptor("file"))
  analyze(@Param("userId") userId: string, @Body("targetRole") targetRole: string, @UploadedFile() file?: { originalname: string; buffer: Buffer; mimetype: string }) {
    if (!file) throw new BadRequestException("Resume file is required");
    if (!file.buffer?.length) throw new BadRequestException("The uploaded resume is empty.");
    if (!targetRole?.trim()) throw new BadRequestException("Target role is required");
    return this.service.analyze(userId, file, targetRole.trim());
  }
}
