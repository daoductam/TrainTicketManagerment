import { describe, expect, test } from 'vitest';
import { hasAllowedRole } from '../roleUtils.js';

describe('hasAllowedRole', () => {
  test('allows admin and gate operator but not normal users', () => {
    expect(hasAllowedRole('ADMIN', ['ADMIN', 'GATE_OPERATOR'])).toBe(true);
    expect(hasAllowedRole('ROLE_GATE_OPERATOR', ['ADMIN', 'GATE_OPERATOR'])).toBe(true);
    expect(hasAllowedRole('USER', ['ADMIN', 'GATE_OPERATOR'])).toBe(false);
  });
});
