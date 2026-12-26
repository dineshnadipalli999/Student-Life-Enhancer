import { IsArray, IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from "class-validator";

export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  mode?: "SINGLE" | "MULTIPLE";
  correctIndex?: number;
  correctOptions?: number[];
  marks: number;
  explanation?: string;
};

export class CreateQuizDto {
  @IsString() @MinLength(2) @MaxLength(200) title!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MaxLength(100) subject?: string;
  @IsOptional() @IsString() @MaxLength(100) topic?: string;
  @IsOptional() @IsInt() @Min(1) durationMin?: number;
  @IsOptional() @IsString() availableFrom?: string;
  @IsOptional() @IsString() availableUntil?: string;
  @IsOptional() @IsString() @MaxLength(2000) instructions?: string;
  @IsArray() questions!: QuizQuestion[];
  @IsOptional() @IsBoolean() published?: boolean;
  @IsOptional() @IsInt() @Min(1) attemptLimit?: number;
  @IsOptional() @IsBoolean() releaseResults?: boolean;
}

export class SubmitQuizDto {
  @IsArray() answers!: { questionId: string; optionIndex?: number; optionIndexes?: number[] }[];
}
