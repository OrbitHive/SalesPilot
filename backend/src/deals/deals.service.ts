import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateDealDto } from './dto/create-deal.dto.js';
import { UpdateDealDto } from './dto/update-deal.dto.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class DealsService {
  constructor(private prisma: PrismaService) {}

  async create(organizationId: string, createDealDto: CreateDealDto) {
    const { attributes, ...rest } = createDealDto;
    
    return this.prisma.deal.create({
      data: {
        ...rest,
        organizationId,
        attributes: attributes ? (attributes as any) : undefined,
      },
    });
  }

  async findAll(organizationId: string) {
    return this.prisma.deal.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        company: true,
        primaryContact: true,
        pipelineStage: true,
      }
    });
  }

  async findOne(id: string, organizationId: string) {
    const deal = await this.prisma.deal.findUnique({
      where: { id, organizationId },
      include: {
        company: true,
        primaryContact: true,
        pipelineStage: true,
      }
    });
    
    if (!deal) {
      throw new NotFoundException(`Deal with ID ${id} not found`);
    }
    
    return deal;
  }

  async update(id: string, organizationId: string, updateDealDto: UpdateDealDto) {
    const { attributes, ...rest } = updateDealDto as any;
    
    await this.findOne(id, organizationId);
    
    return this.prisma.deal.update({
      where: { id, organizationId },
      data: {
        ...rest,
        attributes: attributes ? (attributes as any) : undefined,
      },
    });
  }

  async remove(id: string, organizationId: string) {
    await this.findOne(id, organizationId);
    
    return this.prisma.deal.delete({
      where: { id, organizationId },
    });
  }
}
