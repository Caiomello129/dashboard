import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary() {
    const [products, creatives, websites, tasks] = await Promise.all([
      this.prisma.product.count(),
      this.prisma.creative.count(),
      this.prisma.website.count(),
      this.prisma.task.count(),
    ]);

    return {
      revenue: 18450,
      monthlyGoal: 30000,
      products,
      creatives,
      websites,
      tasks,
      message: 'Dashboard liberado para todos os socios autenticados.',
    };
  }
}
