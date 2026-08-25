/**
 * SalesPilot member roles — restricted to these five values.
 * Better Auth stores role as a string; the application only permits these.
 */
export const MEMBER_ROLES = [
  'owner',
  'admin',
  'manager',
  'sales',
  'support',
] as const;

export type MemberRole = (typeof MEMBER_ROLES)[number];

/**
 * Role hierarchy for authorization — higher index = more privilege.
 */
const ROLE_HIERARCHY: Record<MemberRole, number> = {
  support: 0,
  sales: 1,
  manager: 2,
  admin: 3,
  owner: 4,
};

/**
 * Check whether `role` has at least the privilege level of `requiredRole`.
 */
export function hasMinimumRole(
  role: string,
  requiredRole: MemberRole,
): boolean {
  const roleLevel = ROLE_HIERARCHY[role as MemberRole];
  const requiredLevel = ROLE_HIERARCHY[requiredRole];

  if (roleLevel === undefined || requiredLevel === undefined) {
    return false;
  }

  return roleLevel >= requiredLevel;
}

/**
 * Type-guard: is the given string a valid MemberRole?
 */
export function isMemberRole(value: string): value is MemberRole {
  return MEMBER_ROLES.includes(value as MemberRole);
}
