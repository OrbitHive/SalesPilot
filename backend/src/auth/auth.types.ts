import type { MemberRole } from './permissions.js';

/**
 * Typed representation of the authenticated user from Better Auth session.
 */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Typed representation of a Better Auth session.
 */
export interface AuthSession {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
  activeOrganizationId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Combined session + user as returned by Better Auth's getSession.
 */
export interface UserSession {
  session: AuthSession;
  user: AuthUser;
}

/**
 * Member within a tenant organization.
 */
export interface AuthMember {
  id: string;
  organizationId: string;
  userId: string;
  role: MemberRole;
  createdAt: Date;
}
