import { Body, Controller, Delete, Get, Headers, Param, Patch, Post } from "@nestjs/common";
import { CreateQuizDto, SubmitQuizDto } from "./dto/create-quiz.dto";
import { QuizzesService } from "./quizzes.service";
@Controller("quizzes")
export class QuizzesController {
  constructor(private readonly service: QuizzesService) {}
  @Get() list(@Headers("x-user-id") userId?: string) { return this.service.list(userId); }
  @Get("admin") adminList(@Headers("x-user-id") userId?: string) { return this.service.adminList(userId); }
  @Get(":id") get(@Param("id") id: string, @Headers("x-user-id") userId?: string) { return this.service.get(id, userId); }
  @Post("admin") createGlobal(@Headers("x-user-id") userId: string | undefined, @Body() dto: CreateQuizDto) { return this.service.createGlobal(userId, dto); }
  @Patch("admin/:id") updateGlobal(@Param("id") id: string, @Headers("x-user-id") userId: string | undefined, @Body() dto: Partial<CreateQuizDto>) { return this.service.updateGlobal(id, userId, dto); }
  @Delete("admin/:id") deleteGlobal(@Param("id") id: string, @Headers("x-user-id") userId?: string) { return this.service.deleteGlobal(id, userId); }
  @Post("groups/:groupId") createGroup(@Param("groupId") groupId: string, @Headers("x-user-id") userId: string | undefined, @Body() dto: CreateQuizDto) { return this.service.createGroup(groupId, userId, dto); }
  @Post(":id/submit") submit(@Param("id") id: string, @Headers("x-user-id") userId: string | undefined, @Body() dto: SubmitQuizDto) { return this.service.submit(id, userId, dto); }
  @Get(":id/attempts") attempts(@Param("id") id: string, @Headers("x-user-id") userId?: string) { return this.service.attempts(id, userId); }
}
