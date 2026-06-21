import { SetMetadata } from '@nestjs/common';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete';

export interface PermissionRequirement {
  module: string;
  action: PermissionAction;
}

export const PERMISSION_KEY = 'permission';

export const RequirePermission = (module: string, action: PermissionAction = 'view') =>
  SetMetadata(PERMISSION_KEY, { module, action } satisfies PermissionRequirement);
