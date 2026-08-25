import { Controller, Get, Post, Body, Patch, Param, Delete, UnauthorizedException } from '@nestjs/common';
import { CompaniesService } from './companies.service.js';
import { CreateCompanyDto } from './dto/create-company.dto.js';
import { UpdateCompanyDto } from './dto/update-company.dto.js';
import { Session, OrgRoles } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '../auth/auth.types.js';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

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
    @Body() createCompanyDto: CreateCompanyDto
  ) {
    const orgId = this.getOrgId(session);
    return this.companiesService.create(orgId, createCompanyDto);
  }

  @Get()
  findAll(@Session() session: UserSession) {
    const orgId = this.getOrgId(session);
    return this.companiesService.findAll(orgId);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.companiesService.findOne(id, orgId);
  }

  @Patch(':id')
  @OrgRoles(['owner', 'admin', 'manager'])
  update(
    @Session() session: UserSession, 
    @Param('id') id: string, 
    @Body() updateCompanyDto: UpdateCompanyDto
  ) {
    const orgId = this.getOrgId(session);
    return this.companiesService.update(id, orgId, updateCompanyDto);
  }

  @Delete(':id')
  @OrgRoles(['owner', 'admin'])
  remove(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.companiesService.remove(id, orgId);
  }
}

