import { Body, Controller, Patch, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfileService } from './profile.service';

@UseGuards(JwtAuthGuard)
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Patch('me')
  updateProfile(@Req() request: Request, @Body() dto: UpdateProfileDto) {
    return this.profileService.updateProfile(request.user!.sub, dto);
  }

  @Patch('password')
  updatePassword(@Req() request: Request, @Body() dto: UpdatePasswordDto) {
    return this.profileService.updatePassword(request.user!.sub, dto);
  }
}
