import { IsString, IsOptional, IsObject, IsEnum, IsInt } from 'class-validator';
import { LeadStatus } from '../../generated/prisma/index.js';

export class CreateLeadDto {
  @IsString()
  @IsOptional()
  companyId?: string;

  @IsString()
  @IsOptional()
  contactId?: string;

  @IsString()
  pipelineId: string;

  @IsString()
  pipelineStageId: string;

  @IsString()
  @IsOptional()
  ownerMemberId?: string;

  @IsString()
  @IsOptional()
  source?: string;

  @IsEnum(LeadStatus)
  @IsOptional()
  status?: LeadStatus;

  @IsInt()
  @IsOptional()
  currentScore?: number;

  @IsObject()
  @IsOptional()
  attributes?: Record<string, any>;
}
