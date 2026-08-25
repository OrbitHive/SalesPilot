import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import { UpdateLeadDto } from './dto/update-lead.dto.js';
import { PrismaService } from '../database/prisma.service.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class LeadsService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('ai-queue') private aiQueue: Queue,
  ) {}

  async create(organizationId: string, createLeadDto: CreateLeadDto) {
    const { attributes, ...rest } = createLeadDto;
    
    const lead = await this.prisma.lead.create({
      data: {
        ...rest,
        organizationId,
        attributes: attributes ? (attributes as any) : undefined,
      },
    });

    // Dispatch async event for AI scoring
    await this.aiQueue.add('score-lead', { leadId: lead.id });

    return lead;
  }

  async findAll(organizationId: string) {
    return this.prisma.lead.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        company: true,
        contact: true,
        pipelineStage: true,
      },
    });
  }

  async findOne(id: string, organizationId: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id, organizationId },
      include: {
        company: true,
        contact: true,
        pipelineStage: true,
      }
    });
    
    if (!lead) {
      throw new NotFoundException(`Lead with ID ${id} not found`);
    }
    
    return lead;
  }

  async update(id: string, organizationId: string, updateLeadDto: UpdateLeadDto) {
    const { attributes, ...rest } = updateLeadDto as any;
    
    // Check existence and ownership first
    await this.findOne(id, organizationId);
    
    return this.prisma.lead.update({
      where: { id, organizationId },
      data: {
        ...rest,
        attributes: attributes ? (attributes as any) : undefined,
      },
    });
  }

  async remove(id: string, organizationId: string) {
    // Check existence and ownership first
    await this.findOne(id, organizationId);
    
    return this.prisma.lead.delete({
      where: { id, organizationId },
    });
  }
}
