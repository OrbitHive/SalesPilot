import { Controller, Get, Post, Body, Patch, Param, Delete, UnauthorizedException } from '@nestjs/common';
import { ContactsService } from './contacts.service.js';
import { CreateContactDto } from './dto/create-contact.dto.js';
import { UpdateContactDto } from './dto/update-contact.dto.js';
import { Session, OrgRoles } from '@thallesp/nestjs-better-auth';
import type { UserSession } from '../auth/auth.types.js';

@Controller('contacts')
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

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
    @Body() createContactDto: CreateContactDto
  ) {
    const orgId = this.getOrgId(session);
    return this.contactsService.create(orgId, createContactDto);
  }

  @Get()
  findAll(@Session() session: UserSession) {
    const orgId = this.getOrgId(session);
    return this.contactsService.findAll(orgId);
  }

  @Get(':id')
  findOne(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.contactsService.findOne(id, orgId);
  }

  @Patch(':id')
  @OrgRoles(['owner', 'admin', 'manager', 'sales'])
  update(
    @Session() session: UserSession, 
    @Param('id') id: string, 
    @Body() updateContactDto: UpdateContactDto
  ) {
    const orgId = this.getOrgId(session);
    return this.contactsService.update(id, orgId, updateContactDto);
  }

  @Delete(':id')
  @OrgRoles(['owner', 'admin', 'manager'])
  remove(
    @Session() session: UserSession, 
    @Param('id') id: string
  ) {
    const orgId = this.getOrgId(session);
    return this.contactsService.remove(id, orgId);
  }
}
