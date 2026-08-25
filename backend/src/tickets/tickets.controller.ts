import { Controller, Get, Post, Body, Patch, Param, Delete, UnauthorizedException } from '@nestjs/common';
import { TicketsService } from './tickets.service.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';
import { Session, OrgRoles } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '../auth/auth.types.js';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  private getOrgId(session: UserSession): string {
    const orgId = session.session.activeOrganizationId;
    if (!orgId) {
      throw new UnauthorizedException('No active organization selected');
    }
    return orgId;
  }

  @Post()
  create(
    @Session() session: UserSession, 
    @Body() createTicketDto: CreateTicketDto
  ) {
    const orgId = this.getOrgId(session);
    return this.ticketsService.create(orgId, createTicketDto);
  }

  @Get()
  findAll(@Session() session: UserSession) {
    const orgId = this.getOrgId(session);
    return this.ticketsService.findAll(orgId);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.ticketsService.findOne(id, orgId);
  }

  @Patch(':id')
  @OrgRoles(['owner', 'admin', 'manager', 'support'])
  update(
    @Session() session: UserSession, 
    @Param('id') id: string, 
    @Body() updateTicketDto: UpdateTicketDto
  ) {
    const orgId = this.getOrgId(session);
    return this.ticketsService.update(id, orgId, updateTicketDto);
  }

  @Delete(':id')
  @OrgRoles(['owner', 'admin', 'manager'])
  remove(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.ticketsService.remove(id, orgId);
  }
}
