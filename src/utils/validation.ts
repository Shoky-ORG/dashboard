export const HTI_STAFF_EMAIL_REGEX = /^[a-zA-Z0-9]+([._-][a-zA-Z0-9]+)*@hti\.edu\.eg$/;

export function isValidHtiStaffEmail(email: string): boolean {
  return HTI_STAFF_EMAIL_REGEX.test(email.trim());
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Returns the URL only when it is an absolute http(s) URL, otherwise
 * undefined. Use for every API-supplied value rendered as an href:
 * staff-entered link fields must never become javascript:/data: URLs
 * that execute in the dashboard origin when another staff member clicks.
 */
export function safeHttpUrl(value?: string | null): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return isValidHttpUrl(trimmed) ? trimmed : undefined;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  return null;
}
