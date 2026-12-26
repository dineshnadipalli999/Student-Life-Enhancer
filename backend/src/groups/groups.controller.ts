import { BadRequestException, Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { CreateGroupDto } from "./dto/create-group.dto";
import { CreateResourceDto } from "./dto/create-resource.dto";
import { GroupsService } from "./groups.service";

@Controller("groups")
export class GroupsController {
  constructor(private readonly service: GroupsService) {}

  @Get()
  discover(@Headers("x-user-id") userId: string | undefined, @Query("search") search?: string, @Query("category") category?: string) {
    return this.service.discover(userId, search, category);
  }

  @Get("mine")
  mine(@Headers("x-user-id") userId?: string) { return this.service.mine(userId); }

  @Get("admin/all")
  adminAll(@Headers("x-user-id") userId?: string) { return this.service.adminAll(userId); }

  @Delete("admin/:id")
  adminRemove(@Param("id") id: string, @Headers("x-user-id") userId?: string) { return this.service.adminRemove(id, userId); }

  @Post()
  create(@Headers("x-user-id") userId: string | undefined, @Body() dto: CreateGroupDto) { return this.service.create(userId, dto); }

  @Get(":id")
  details(@Param("id") id: string, @Headers("x-user-id") userId?: string) { return this.service.details(id, userId); }

  @Patch(":id")
  update(@Param("id") id: string, @Headers("x-user-id") userId: string | undefined, @Body() dto: Partial<CreateGroupDto>) { return this.service.update(id, userId, dto); }

  @Delete(":id")
  remove(@Param("id") id: string, @Headers("x-user-id") userId?: string) { return this.service.remove(id, userId); }

  @Post(":id/join")
  join(@Param("id") id: string, @Headers("x-user-id") userId?: string) { return this.service.join(id, userId); }

  @Delete(":id/membership")
  leave(@Param("id") id: string, @Headers("x-user-id") userId?: string) { return this.service.leave(id, userId); }

  @Post(":id/resources")
  @UseInterceptors(FileInterceptor("file"))
  addResource(@Param("id") id: string, @Headers("x-user-id") userId: string | undefined, @Body() dto: CreateResourceDto, @UploadedFile() file?: { originalname: string; buffer: Buffer; mimetype: string }) {
    if (dto.type === "VIDEO" && !dto.url?.trim() && !file?.buffer?.length) throw new BadRequestException("Add a video URL or choose a video file");
    return this.service.addResource(id, userId, dto, file);
  }

  @Patch(":id/resources/:resourceId")
  updateResource(@Param("id") id: string, @Param("resourceId") resourceId: string, @Headers("x-user-id") userId: string | undefined, @Body() dto: Partial<CreateResourceDto>) {
    return this.service.updateResource(id, resourceId, userId, dto);
  }

  @Delete(":id/resources/:resourceId")
  deleteResource(@Param("id") id: string, @Param("resourceId") resourceId: string, @Headers("x-user-id") userId?: string) {
    return this.service.deleteResource(id, resourceId, userId);
  }
}
