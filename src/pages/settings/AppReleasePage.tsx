import React, { useCallback, useEffect, useRef, useState } from 'react';
import { appVersionApi } from '@/api/appVersion';
import { AppVersionInfo } from '@/types/api';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toast } from '@/components/ui/Toast';
import { LoadingState } from '@/components/ui/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import {
  AppReleaseFormErrors,
  AppReleaseFormValues,
  parseReleaseNotes,
  validateAppReleaseForm,
} from '@/utils/validation';
import { Download, RefreshCw, Smartphone } from 'lucide-react';
import './AppReleasePage.css';

const EMPTY_FORM: AppReleaseFormValues = {
  version: '',
  versionCode: '',
  downloadUrl: '',
  mandatory: false,
  releaseNotes: '',
};

function toFormValues(info: AppVersionInfo): AppReleaseFormValues {
  return {
    version: info.version,
    versionCode: info.versionCode ? String(info.versionCode) : '',
    downloadUrl: info.downloadUrl,
    mandatory: info.mandatory,
    releaseNotes: info.releaseNotes.join('\n'),
  };
}

/**
 * Super-admin only (route + nav gated by 'app_release.manage'): edits the
 * mobile app release metadata served by GET /app/version.
 */
export const AppReleasePage: React.FC = () => {
  const [form, setForm] = useState<AppReleaseFormValues>(EMPTY_FORM);
  const [loaded, setLoaded] = useState<AppReleaseFormValues | null>(null);
  const [errors, setErrors] = useState<AppReleaseFormErrors>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadSeq = useRef(0);

  const load = useCallback(async (signal?: AbortSignal) => {
    const seq = ++loadSeq.current;
    setIsLoading(true);
    setLoadError('');
    try {
      const info = await appVersionApi.get(signal);
      if (seq !== loadSeq.current) return;
      const values = toFormValues(info);
      setForm(values);
      setLoaded(values);
      setErrors({});
    } catch (err: any) {
      if (seq !== loadSeq.current || signal?.aborted) return;
      setLoadError(typeof err === 'string' ? err : 'Failed to load the current app release.');
    } finally {
      if (seq === loadSeq.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const updateField = <K extends keyof AppReleaseFormValues>(field: K, value: AppReleaseFormValues[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const isDirty = loaded !== null && JSON.stringify(form) !== JSON.stringify(loaded);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const fieldErrors = validateAppReleaseForm(form);
    setErrors(fieldErrors);
    const firstInvalid = (Object.keys(fieldErrors) as (keyof AppReleaseFormErrors)[])[0];
    if (firstInvalid) {
      setToast({ message: 'Please fix the highlighted fields and try again.', type: 'error' });
      document.getElementById(`app-release-${firstInvalid}`)?.focus();
      return;
    }

    // Turning a release mandatory forces every installed app to update;
    // confirm that step explicitly (same pattern as notification broadcasts).
    if (form.mandatory && !loaded?.mandatory) {
      const confirmed = window.confirm(
        `Publish version ${form.version.trim()} as a MANDATORY update? ` +
          'Users on older versions will be required to update before they can continue.',
      );
      if (!confirmed) return;
    }

    const payload: AppVersionInfo = {
      version: form.version.trim(),
      versionCode: Number(form.versionCode.trim()),
      downloadUrl: form.downloadUrl.trim(),
      mandatory: form.mandatory,
      releaseNotes: parseReleaseNotes(form.releaseNotes),
    };

    setIsSaving(true);
    try {
      const saved = await appVersionApi.update(payload);
      const values = toFormValues(saved);
      setForm(values);
      setLoaded(values);
      setErrors({});
      setToast({
        message: `App release updated. Version ${saved.version} (code ${saved.versionCode}) is now live.`,
        type: 'success',
      });
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Failed to save the app release.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="app-release-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div>
        <h2 className="app-release-title">App Release</h2>
        <p className="app-release-subtitle">
          Control the mobile app version, download link, and update prompt shown to students.
          Only super admins can change these settings.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Mobile App Version"
          subtitle="Published immediately to the app via the public version endpoint"
        />
        <CardBody>
          {isLoading ? (
            <LoadingState message="Loading current app release..." />
          ) : loadError ? (
            <ErrorState
              title="Could Not Load App Release"
              message={loadError}
              onRetry={() => void load()}
            />
          ) : (
            <form onSubmit={handleSave} noValidate className="app-release-form">
              <div className="app-release-grid">
                <Input
                  id="app-release-version"
                  label="Version"
                  placeholder="e.g. 1.2.0"
                  helperText="Semantic version shown to users, e.g. 1.2.0"
                  error={errors.version}
                  value={form.version}
                  onChange={(e) => updateField('version', e.target.value)}
                  leftIcon={<Smartphone size={18} />}
                  autoComplete="off"
                  disabled={isSaving}
                  required
                />
                <Input
                  id="app-release-versionCode"
                  label="Version Code"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  placeholder="e.g. 12"
                  helperText="Positive whole number; increase it with every release"
                  error={errors.versionCode}
                  value={form.versionCode}
                  onChange={(e) => updateField('versionCode', e.target.value)}
                  autoComplete="off"
                  disabled={isSaving}
                  required
                />
              </div>

              <Input
                id="app-release-downloadUrl"
                label="Download URL"
                type="url"
                inputMode="url"
                placeholder="https://example.com/app-release.apk"
                helperText="Direct https:// link users are sent to for the update"
                error={errors.downloadUrl}
                value={form.downloadUrl}
                onChange={(e) => updateField('downloadUrl', e.target.value)}
                leftIcon={<Download size={18} />}
                autoComplete="off"
                disabled={isSaving}
                required
              />

              <div className="shoky-input-group">
                <label htmlFor="app-release-releaseNotes" className="input-label">
                  Release Notes
                </label>
                <textarea
                  id="app-release-releaseNotes"
                  className="shoky-input app-release-textarea"
                  rows={6}
                  placeholder={'What is new in this version?\nOne note per line'}
                  value={form.releaseNotes}
                  onChange={(e) => updateField('releaseNotes', e.target.value)}
                  aria-describedby="app-release-releaseNotes-hint"
                  disabled={isSaving}
                />
                <span id="app-release-releaseNotes-hint" className="input-helper-msg">
                  One note per line. Blank lines are ignored.
                </span>
              </div>

              <label className="app-release-mandatory" htmlFor="app-release-mandatory">
                <input
                  id="app-release-mandatory"
                  type="checkbox"
                  checked={form.mandatory}
                  onChange={(e) => updateField('mandatory', e.target.checked)}
                  disabled={isSaving}
                />
                <span>
                  <span className="app-release-mandatory-label">Mandatory update</span>
                  <span className="app-release-mandatory-hint">
                    Users on older versions must update before they can continue using the app.
                  </span>
                </span>
              </label>

              <div className="app-release-actions">
                {isDirty && <span className="app-release-dirty">Unsaved changes</span>}
                <Button
                  type="button"
                  variant="outline"
                  leftIcon={<RefreshCw size={16} />}
                  onClick={() => void load()}
                  disabled={isSaving}
                >
                  Reload
                </Button>
                <Button type="submit" variant="primary" isLoading={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Release'}
                </Button>
              </div>
            </form>
          )}
        </CardBody>
      </Card>
    </div>
  );
};
