import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermission } from '../permissions/permission.decorator';
import { PermissionGuard } from '../permissions/permission.guard';
import { CreativesService } from './creatives.service';

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('creatives')
export class CreativesController {
  constructor(private readonly creativesService: CreativesService) {}

  @RequirePermission('creatives', 'view')
  @Get()
  findAll(@Req() request: Request) {
    return this.creativesService.findVisibleForUser(request.user!.sub);
  }
}
