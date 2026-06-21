import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WebsitesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.website.findMany({
      include: {
        product: { select: { id: true, name: true } },
        responsible: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
