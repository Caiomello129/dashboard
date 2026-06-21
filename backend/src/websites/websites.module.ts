import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PermissionGuard } from '../permissions/permission.guard';
import { WebsitesController } from './websites.controller';
import { WebsitesService } from './websites.service';

@Module({
  imports: [AuthModule],
  controllers: [WebsitesController],
  providers: [WebsitesService, PermissionGuard],
})
export class WebsitesModule {}
