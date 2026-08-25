import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCompanyDto } from './dto/create-company.dto.js';
import { UpdateCompanyDto } from './dto/update-company.dto.js';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class CompaniesService {
  constructor(private prisma: PrismaService) {}

  async create(organizationId: string, createCompanyDto: CreateCompanyDto) {
    const { attributes, ...rest } = createCompanyDto;
    
    return this.prisma.company.create({
      data: {
        ...rest,
        organizationId,
        attributes: attributes ? (attributes as any) : undefined,
      },
    });
  }

  async findAll(organizationId: string) {
    return this.prisma.company.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, organizationId: string) {
    const company = await this.prisma.company.findUnique({
      where: { id, organizationId },
    });
    
    if (!company) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }
    
    return company;
  }

  async update(id: string, organizationId: string, updateCompanyDto: UpdateCompanyDto) {
    const { attributes, ...rest } = updateCompanyDto;
    
    // Check existence and ownership first
    await this.findOne(id, organizationId);
    
    return this.prisma.company.update({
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
    
    return this.prisma.company.delete({
      where: { id, organizationId },
    });
  }
}
