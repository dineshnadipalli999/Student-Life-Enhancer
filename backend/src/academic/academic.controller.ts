import { Body, Controller, Get, Headers, Param, Post } from "@nestjs/common";
import { CreateAcademicRecordDto } from "./dto/create-academic-record.dto";
import { AcademicService } from "./academic.service";

@Controller("academic")
export class AcademicController {
  constructor(private readonly service: AcademicService) {}
  @Get(":userId/analysis")
  analysis(@Param("userId") userId: string, @Headers("x-user-id") requesterId?: string) { return this.service.analysis(userId, requesterId); }
  @Get(":userId/recommendations")
  recommendations(@Param("userId") userId: string, @Headers("x-user-id") requesterId?: string) { return this.service.recommendations(userId, requesterId); }
  @Post(":userId/records")
  record(@Param("userId") userId: string, @Headers("x-user-id") requesterId: string | undefined, @Body() dto: CreateAcademicRecordDto) { return this.service.record(userId, requesterId, dto); }
  @Get("admin/:userId")
  adminAnalysis(@Param("userId") userId: string, @Headers("x-user-id") requesterId?: string) { return this.service.adminAnalysis(userId, requesterId); }
}
