import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateContactDto } from './dto/create-contact.dto.js';
import { UpdateContactDto } from './dto/update-contact.dto.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class ContactsService {
  constructor(private prisma: PrismaService) {}

  async create(organizationId: string, createContactDto: CreateContactDto) {
    const { attributes, ...rest } = createContactDto;
    
    return this.prisma.contact.create({
      data: {
        ...rest,
        organizationId,
        attributes: attributes ? (attributes as any) : undefined,
      },
    });
  }

  async findAll(organizationId: string) {
    return this.prisma.contact.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        company: true
      }
    });
  }

  async findOne(id: string, organizationId: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id, organizationId },
      include: {
        company: true
      }
    });
    
    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }
    
    return contact;
  }

  async update(id: string, organizationId: string, updateContactDto: UpdateContactDto) {
    const { attributes, ...rest } = updateContactDto as any;
    
    await this.findOne(id, organizationId);
    
    return this.prisma.contact.update({
      where: { id, organizationId },
      data: {
        ...rest,
        attributes: attributes ? (attributes as any) : undefined,
      },
    });
  }

  async remove(id: string, organizationId: string) {
    await this.findOne(id, organizationId);
    
    return this.prisma.contact.delete({
      where: { id, organizationId },
    });
  }
}
