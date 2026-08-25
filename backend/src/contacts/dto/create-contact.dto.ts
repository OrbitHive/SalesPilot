import { IsString, IsOptional, IsEmail, IsObject } from 'class-validator';

export class CreateContactDto {
  @IsString()
  @IsOptional()
  companyId?: string;

  @IsString()
  name: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  jobTitle?: string;

  @IsString()
  @IsOptional()
  ownerMemberId?: string;

  @IsObject()
  @IsOptional()
  attributes?: Record<string, any>;
}
