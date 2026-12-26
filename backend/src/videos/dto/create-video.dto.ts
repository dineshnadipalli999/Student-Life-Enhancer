import { IsBoolean, IsOptional, IsString, IsUrl, MaxLength, MinLength } from "class-validator";
import { Transform } from "class-transformer";
export class CreateVideoDto {
  @IsString() @MinLength(2) @MaxLength(200) title!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MaxLength(100) subject?: string;
  @IsOptional() @IsString() @MaxLength(100) topic?: string;
  @IsOptional() @IsUrl({ require_tld: false }) url?: string;
  @IsOptional() @IsUrl({ require_tld: false }) thumbnailUrl?: string;
  @IsOptional() @Transform(({ value }) => value === true || value === "true") @IsBoolean() published?: boolean;
}
