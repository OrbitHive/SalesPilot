import { Controller, Get, Post, Body, Patch, Param, Delete, UnauthorizedException } from '@nestjs/common';
import { LeadsService } from './leads.service.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import { UpdateLeadDto } from './dto/update-lead.dto.js';
import { Session, OrgRoles } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '../auth/auth.types.js';

@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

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
    @Body() createLeadDto: CreateLeadDto
  ) {
    const orgId = this.getOrgId(session);
    return this.leadsService.create(orgId, createLeadDto);
  }

  @Get()
  findAll(@Session() session: UserSession) {
    const orgId = this.getOrgId(session);
    return this.leadsService.findAll(orgId);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.leadsService.findOne(id, orgId);
  }

  @Patch(':id')
  @OrgRoles(['owner', 'admin', 'manager', 'sales'])
  update(
    @Session() session: UserSession, 
    @Param('id') id: string, 
    @Body() updateLeadDto: UpdateLeadDto
  ) {
    const orgId = this.getOrgId(session);
    return this.leadsService.update(id, orgId, updateLeadDto);
  }

  @Delete(':id')
  @OrgRoles(['owner', 'admin', 'manager'])
  remove(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.leadsService.remove(id, orgId);
  }
}

