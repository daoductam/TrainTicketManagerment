export function hasAllowedRole(role, allowedRoles = []) {
  const normalized = String(role || '').replace('ROLE_', '').toUpperCase();
  return allowedRoles.map((item) => String(item).replace('ROLE_', '').toUpperCase()).includes(normalized);
}
