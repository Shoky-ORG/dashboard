export type RoleEnum = 'super_admin' | 'admin' | 'doctor' | 'ta' | 'student';

export type Department = 'engineering' | 'computer_science' | 'business_administration';

export type Track = 'AI' | 'CyberSecurity' | 'WebDevelopment' | 'Flutter' | 'UiUX';

export type InstructorRole = 'doctor' | 'ta';

export type MaterialType = 'pdf' | 'link' | 'image' | 'document';

export type DeliveryMethod = 'in_lecture' | 'external_link';

export type NotificationType = 'general' | 'grade' | 'assignment' | 'course' | 'system' | 'announcement';

export type NotificationTargetType = 'all' | 'course_specific' | 'specific_users' | 'student_range';

export interface UserRole {
  id: number;
  name: RoleEnum;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  username?: string;
  role: UserRole;
  department?: Department;
  avatar_url?: string;
  isActive: boolean;
  created_at?: string;
  createdAt?: string;
  updatedAt?: string;
  enrolled_courses?: number;
  completed_courses?: number;
}

export interface Course {
  creator?: { id: number; name?: string };
  id: number;
  name?: string;
  code: string;
  title_ar: string;
  title_en?: string;
  department: Department;
  description?: string;
  credit_hours?: number;
  academic_year?: number;
  semester?: number;
  is_active?: boolean;
  created_by?: number;
  created_at?: string;
  updated_at?: string;
  instructors?: CourseInstructor[];
  chapters?: Chapter[];
}

export interface CourseInstructor {
  name: string;
  assigned_at?: string;
  role_in_course: InstructorRole;
  id?: number;
  course_id?: number;
  user_id: number;
  role?: InstructorRole;
  user?: User;
}

export interface Chapter {
  creator?: { id: number | null };
  id: number;
  course_id?: number;
  chapter_number?: number;
  title_ar: string;
  title_en?: string;
  order_index?: number;
  title?: string;
  description?: string;
  order?: number;
  created_at?: string;
  updated_at?: string;
  materials?: Material[];
}

export interface MaterialUploader {
  id: number;
  name: string | null;
  role_in_course: InstructorRole | null;
}

export interface Material {
  uploader?: MaterialUploader;
  id: number;
  chapter_id?: number;
  title: string;
  description?: string;
  material_type?: MaterialType;
  type?: MaterialType;
  file_url?: string;
  storage_url?: string;
  file_size_bytes?: number | null;
  reference_title?: string | null;
  reference_author?: string | null;
  reference_edition?: string | null;
  reference_link?: string | null;
  external_link?: string;
  is_visible?: boolean;
  uploaded_at?: string;
  updated_at?: string;
  created_at?: string;
}

export interface Assignment {
  id: number;
  course_id?: number;
  title: string;
  description?: string | null;
  delivery_method: DeliveryMethod;
  target_group?: string | null;
  external_form_link?: string | null;
  meeting_point?: string | null;
  due_date?: string | null;
  max_grade: number;
  max_score?: number;
  assignment_file_url?: string | null;
  external_link?: string;
  file_url?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  course?: { id: number; title_ar?: string; title_en?: string };
  creator?: { id: number; fullName?: string; username?: string };
}

export interface StudentProfile {
  id?: number;
  user_id: number;
  student_number: string;
  department: Department;
  track: Track;
  enrollment_year?: number;
  gpa?: number | null;
  bio?: string | null;
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
  user?: {
    id: number;
    fullName: string;
    email?: string;
    username?: string;
  };
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  target_type: NotificationTargetType;
  is_read?: boolean;
  read_at?: string | null;
  created_at?: string;
  created_by?: { id: number; name: string } | null;
}

export interface AppVersionInfo {
  version: string;
  versionCode: number;
  downloadUrl: string;
  mandatory: boolean;
  releaseNotes: string[];
}

export interface NormalizedPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: NormalizedPagination;
}

export interface ApiResponse<T = any> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  meta?: any;
}
