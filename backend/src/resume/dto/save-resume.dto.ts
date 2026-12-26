import { IsIn, IsObject, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class SaveResumeDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsString()
  @IsIn(["ats", "modern", "technical"])
  template?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  targetRole?: string;

  @IsObject()
  data!: Record<string, unknown>;
}
