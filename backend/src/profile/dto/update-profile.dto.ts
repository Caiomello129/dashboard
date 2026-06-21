import { IsInt, IsOptional, IsString, IsUrl, Max, Min } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsInt()
  @Min(12)
  @Max(100)
  age?: number;

  @IsOptional()
  @IsUrl()
  avatarUrl?: string;
}
