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

/** Semver-ish app version: "1.2" or "1.2.3", optional -prerelease/+build. */
export const APP_VERSION_REGEX = /^\d+\.\d+(?:\.\d+)?(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export interface AppReleaseFormValues {
  version: string;
  versionCode: string;
  downloadUrl: string;
  mandatory: boolean;
  /** One release note per line, as typed in the textarea. */
  releaseNotes: string;
}

export type AppReleaseFormErrors = Partial<
  Record<'version' | 'versionCode' | 'downloadUrl' | 'releaseNotes', string>
>;

/** Split the release-notes textarea into trimmed, non-empty lines. */
export function parseReleaseNotes(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Client-side validation for the App Release form. The server validates
 * again on PUT /app/version; this only gives immediate field feedback.
 */
export function validateAppReleaseForm(values: AppReleaseFormValues): AppReleaseFormErrors {
  const errors: AppReleaseFormErrors = {};

  if (!APP_VERSION_REGEX.test(values.version.trim())) {
    errors.version = 'Enter a version like 1.2.0.';
  }

  const versionCode = values.versionCode.trim();
  if (!/^\d+$/.test(versionCode) || !Number.isSafeInteger(Number(versionCode)) || Number(versionCode) < 1) {
    errors.versionCode = 'Enter a positive whole number (e.g. 12).';
  }

  let downloadUrlValid = false;
  try {
    const parsed = new URL(values.downloadUrl.trim());
    downloadUrlValid = parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    downloadUrlValid = false;
  }
  if (!downloadUrlValid) {
    errors.downloadUrl = 'Enter a valid https:// download URL.';
  }

  return errors;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  return null;
}
