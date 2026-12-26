import {
  Department,
  DeliveryMethod,
  MaterialType,
  NotificationTargetType,
  NotificationType,
  RoleEnum,
} from '@/types/api';

export const DEPARTMENT_LABELS: Record<Department, string> = {
  computer_science: 'Computer Science',
  engineering: 'Engineering',
  business_administration: 'Business Administration',
};

export const ROLE_LABELS: Record<RoleEnum, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  doctor: 'Doctor',
  ta: 'Teaching Assistant',
  student: 'Student',
};

export const MATERIAL_TYPE_LABELS: Record<MaterialType, string> = {
  pdf: 'PDF Document',
  link: 'Web Link',
  image: 'Image',
  document: 'Office Document',
};

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  external_link: 'External Form / Link',
  in_lecture: 'In-Lecture Submission',
};

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  general: 'General',
  announcement: 'Announcement',
  course: 'Course Update',
  assignment: 'Assignment',
  grade: 'Grade',
  system: 'System',
};

export const NOTIFICATION_TARGET_LABELS: Record<NotificationTargetType, string> = {
  all: 'All Users',
  course_specific: 'Course Students',
  specific_users: 'Specific Students',
  student_range: 'Student Range',
};

export function formatDepartment(department?: Department | string | null): string {
  if (!department) return 'Unassigned';
  return DEPARTMENT_LABELS[department as Department] || department.replace(/_/g, ' ');
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(value?: string | Date | null, includeTime = false): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return includeTime
    ? date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : date.toLocaleDateString(undefined, { dateStyle: 'medium' });
}

export function formatRelativeTime(value?: string | Date | null): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(date);
}

/**
 * Formats a Date as a `datetime-local` input value in local time.
 * Using toISOString().slice(0, 16) instead would show UTC wall-clock time
 * and shift the stored value by the timezone offset on every edit-save.
 */
export function toLocalDateTimeInputValue(date: Date): string {
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
