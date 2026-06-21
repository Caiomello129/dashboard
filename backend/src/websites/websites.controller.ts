import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermission } from '../permissions/permission.decorator';
import { PermissionGuard } from '../permissions/permission.guard';
import { WebsitesService } from './websites.service';

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('websites')
export class WebsitesController {
  constructor(private readonly websitesService: WebsitesService) {}

  @RequirePermission('websites', 'view')
  @Get()
  findAll() {
    return this.websitesService.findAll();
  }
}
