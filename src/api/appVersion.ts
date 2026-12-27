import { apiClient } from './client';
import { ApiResponse, AppVersionInfo } from '@/types/api';

/**
 * Mobile app release metadata.
 *
 * Contract (backend):
 *   GET /app/version  public       -> envelope data { version, versionCode,
 *                                     downloadUrl, mandatory, releaseNotes[] }
 *   PUT /app/version  super_admin  -> same fields, validated server-side
 *
 * Both go through the shared apiClient, so the base URL
 * (https://v1.apishoky.tech/api/v1 in production) and the bearer-token /
 * refresh handling match every other dashboard request.
 */
function normalizeAppVersion(data: Partial<AppVersionInfo> | null | undefined): AppVersionInfo {
  return {
    version: typeof data?.version === 'string' ? data.version : '',
    versionCode: Number(data?.versionCode) || 0,
    downloadUrl: typeof data?.downloadUrl === 'string' ? data.downloadUrl : '',
    mandatory: data?.mandatory === true,
    releaseNotes: Array.isArray(data?.releaseNotes)
      ? data.releaseNotes.filter((note): note is string => typeof note === 'string')
      : [],
  };
}

function unwrap(data: ApiResponse<AppVersionInfo>): AppVersionInfo | null {
  // Contract is the standard envelope; tolerate a raw object too so a
  // backend variation cannot blank the form.
  const inner = data?.data ?? (data as unknown as Partial<AppVersionInfo>);
  return inner && typeof inner === 'object' && 'version' in inner
    ? normalizeAppVersion(inner)
    : null;
}

export const appVersionApi = {
  async get(signal?: AbortSignal): Promise<AppVersionInfo> {
    const { data } = await apiClient.get<ApiResponse<AppVersionInfo>>('/app/version', { signal });
    return unwrap(data) ?? normalizeAppVersion(null);
  },

  async update(payload: AppVersionInfo): Promise<AppVersionInfo> {
    const { data } = await apiClient.put<ApiResponse<AppVersionInfo>>('/app/version', payload);
    // Prefer the server's stored copy; fall back to what was sent if the
    // envelope carries no data payload.
    return unwrap(data) ?? payload;
  },
};
