import { Controller, Get, Post, Body, Patch, Param, Delete, UnauthorizedException } from '@nestjs/common';
import { DealsService } from './deals.service.js';
import { CreateDealDto } from './dto/create-deal.dto.js';
import { UpdateDealDto } from './dto/update-deal.dto.js';
import { Session, OrgRoles } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '../auth/auth.types.js';

@Controller('deals')
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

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
    @Body() createDealDto: CreateDealDto
  ) {
    const orgId = this.getOrgId(session);
    return this.dealsService.create(orgId, createDealDto);
  }

  @Get()
  findAll(@Session() session: UserSession) {
    const orgId = this.getOrgId(session);
    return this.dealsService.findAll(orgId);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.dealsService.findOne(id, orgId);
  }

  @Patch(':id')
  @OrgRoles(['owner', 'admin', 'manager', 'sales'])
  update(
    @Session() session: UserSession, 
    @Param('id') id: string, 
    @Body() updateDealDto: UpdateDealDto
  ) {
    const orgId = this.getOrgId(session);
    return this.dealsService.update(id, orgId, updateDealDto);
  }

  @Delete(':id')
  @OrgRoles(['owner', 'admin', 'manager'])
  remove(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.dealsService.remove(id, orgId);
  }
}
