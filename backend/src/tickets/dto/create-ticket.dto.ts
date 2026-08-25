import { IsString, IsOptional, IsEnum } from 'class-validator';
import { TicketPriority, TicketStatus } from '../../generated/prisma/index.js';

export class CreateTicketDto {
  @IsString()
  conversationId: string;

  @IsString()
  @IsOptional()
  customerCompanyId?: string;

  @IsString()
  @IsOptional()
  customerContactId?: string;

  @IsString()
  title: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsEnum(TicketPriority)
  @IsOptional()
  priority?: TicketPriority;

  @IsEnum(TicketStatus)
  @IsOptional()
  status?: TicketStatus;

  @IsString()
  @IsOptional()
  assigneeMemberId?: string;
}
