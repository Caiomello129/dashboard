import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        age: true,
        avatarUrl: true,
        status: true,
        role: {
          select: {
            name: true,
            slug: true,
          },
        },
      },
      orderBy: { fullName: 'asc' },
    });
  }
}
