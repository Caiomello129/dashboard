import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PermissionGuard } from '../permissions/permission.guard';
import { CreativesController } from './creatives.controller';
import { CreativesService } from './creatives.service';

@Module({
  imports: [AuthModule],
  controllers: [CreativesController],
  providers: [CreativesService, PermissionGuard],
})
export class CreativesModule {}
