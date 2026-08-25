import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  async create(organizationId: string, createTicketDto: CreateTicketDto) {
    return this.prisma.ticket.create({
      data: {
        ...createTicketDto,
        organizationId,
      },
    });
  }

  async findAll(organizationId: string) {
    return this.prisma.ticket.findMany({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
      include: {
        customerCompany: true,
        customerContact: true,
      }
    });
  }

  async findOne(id: string, organizationId: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id, organizationId },
      include: {
        customerCompany: true,
        customerContact: true,
      }
    });
    
    if (!ticket) {
      throw new NotFoundException(`Ticket with ID ${id} not found`);
    }
    
    return ticket;
  }

  async update(id: string, organizationId: string, updateTicketDto: UpdateTicketDto) {
    await this.findOne(id, organizationId);
    
    return this.prisma.ticket.update({
      where: { id, organizationId },
      data: updateTicketDto,
    });
  }

  async remove(id: string, organizationId: string) {
    await this.findOne(id, organizationId);
    
    return this.prisma.ticket.delete({
      where: { id, organizationId },
    });
  }
}
