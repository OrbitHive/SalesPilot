import { Controller, Get, NotFoundException } from '@nestjs/common';
import { Session, AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { UsersService } from './users.service.js';
import type { UserSession } from '../auth/auth.types.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * GET /users/me — returns the authenticated user's profile.
   * Protected by the global AuthGuard (no extra decorator needed).
   */
  @Get('me')
  async getMe(@Session() session: UserSession) {
    const profile = await this.usersService.getProfile(session.user.id);

    if (!profile) {
      throw new NotFoundException('User profile not found');
    }

    return { user: profile };
  }

  /**
   * GET /users/me/organizations — list all organizations the user belongs to.
   */
  @Get('me/organizations')
  async getMyOrganizations(@Session() session: UserSession) {
    const memberships = await this.usersService.getUserOrganizations(
      session.user.id,
    );

    return {
      organizations: memberships.map((m) => ({
        id: m.organization.id,
        name: m.organization.name,
        slug: m.organization.slug,
        logo: m.organization.logo,
        role: m.role,
        memberId: m.id,
      })),
    };
  }

  /**
   * GET /users/me/membership — get active organization membership.
   */
  @Get('me/membership')
  async getMyMembership(@Session() session: UserSession) {
    const orgId = session.session.activeOrganizationId;

    if (!orgId) {
      return { membership: null, message: 'No active organization selected' };
    }

    const membership = await this.usersService.getActiveMembership(
      session.user.id,
      orgId,
    );

    if (!membership) {
      throw new NotFoundException(
        'Membership not found for active organization',
      );
    }

    return { membership };
  }

  /**
   * GET /users/health — public health check (no auth required).
   */
  @Get('health')
  @AllowAnonymous()
  healthCheck() {
    return { status: 'ok', module: 'users' };
  }
}
