import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CreativesService {
  constructor(private readonly prisma: PrismaService) {}

  async findVisibleForUser(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { role: true },
    });

    const where =
      user.role.slug === 'owner'
        ? {}
        : user.role.slug === 'sites_image'
          ? { type: 'IMAGE' as const }
          : user.role.slug === 'video_creatives'
            ? { type: 'VIDEO' as const }
            : { responsibleId: user.id };

    return this.prisma.creative.findMany({
      where,
      include: {
        product: { select: { id: true, name: true } },
        responsible: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
