import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Max, Min, MinLength } from "class-validator";
import { AssessmentKind } from "@prisma/client";

export class CreateAcademicRecordDto {
  @IsString()
  @MinLength(2)
  subject!: string;
  @IsOptional()
  @IsString()
  topic?: string;
  @IsEnum(AssessmentKind)
  kind!: AssessmentKind;
  @IsNumber()
  @Min(0)
  score!: number;
  @IsNumber()
  @Min(0.01)
  maxScore!: number;
  @IsOptional()
  @IsNumber()
  @Min(1)
  attempts?: number;
  @IsOptional()
  @IsDateString()
  occurredAt?: string;
}
