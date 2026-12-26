import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { coursesApi } from '@/api/courses';
import { instructorsApi } from '@/api/instructors';
import { chaptersApi, CreateChapterParams } from '@/api/chapters';
import { materialsApi, CreateMaterialParams } from '@/api/materials';
import { assignmentsApi, CreateAssignmentParams } from '@/api/assignments';
import { allPages } from '@/utils/pagination';
import { isValidHttpUrl, safeHttpUrl } from '@/utils/validation';
import { toLocalDateTimeInputValue } from '@/utils/format';
import { EnrollmentRow, enrollmentApi } from '@/api/enrollment';
import { usersApi, AssignableTa } from '@/api/users';
import {
  Course,
  CourseInstructor,
  Chapter,
  Material,
  Assignment,
  StudentProfile,
  InstructorRole,
  MaterialType,
  DeliveryMethod,
  User,
} from '@/types/api';
import { useAuth } from '@/auth/AuthContext';
import { can } from '@/auth/permissions';
import { PermissionGate } from '@/components/common/PermissionGate';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { DataTable, Column } from '@/components/ui/DataTable';
import { Tabs, TabItem } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge, DepartmentBadge, RoleBadge } from '@/components/ui/Badge';
import { FileUploader } from '@/components/ui/FileUploader';
import { Toast } from '@/components/ui/Toast';
import { LoadingState } from '@/components/ui/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import {
  ArrowLeft,
  BookOpen,
  UserCheck,
  GraduationCap,
  Layers,
  FileText,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  File,
  Download,
  Calendar,
  Award,
} from 'lucide-react';
import './CourseDetailsPage.css';

export const CourseDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const courseId = Number(id);
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [course, setCourse] = useState<Course | null>(null);
  const [instructors, setInstructors] = useState<CourseInstructor[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [students, setStudents] = useState<EnrollmentRow[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Modals state
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState<InstructorRole>('ta');

  const [isChapterModalOpen, setIsChapterModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterTitleAr, setChapterTitleAr] = useState('');
  const [chapterTitleEn, setChapterTitleEn] = useState('');
  const [chapterDesc, setChapterDesc] = useState('');
  const [chapterOrder, setChapterOrder] = useState('1');

  const [selectedChapterId, setSelectedChapterId] = useState<number | null>(null);
  const [chapterMaterials, setChapterMaterials] = useState<Record<number, Material[]>>({});

  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<{ chapterId: number; material: Material } | null>(null);
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialDesc, setMaterialDesc] = useState('');
  const [materialType, setMaterialType] = useState<MaterialType>('pdf');
  const [materialLink, setMaterialLink] = useState('');
  const [materialFile, setMaterialFile] = useState<File | null>(null);

  const [editingAssignment,setEditingAssignment] = useState<Assignment | null>(null);
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentDesc, setAssignmentDesc] = useState('');
  const [assignmentDueDate, setAssignmentDueDate] = useState('');
  const [assignmentMaxScore, setAssignmentMaxScore] = useState('100');
  const [assignmentDeliveryMethod, setAssignmentDeliveryMethod] = useState<DeliveryMethod>('external_link');
  const [assignmentLink, setAssignmentLink] = useState('');
  const [assignmentFile, setAssignmentFile] = useState<File | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [staffUsers, setStaffUsers] = useState<User[]>([]);
  const [taUsers, setTaUsers] = useState<AssignableTa[]>([]);
  const [taLoading, setTaLoading] = useState(false);
  const [taError, setTaError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{ title: string; message: string; action: () => Promise<void> } | null>(null);

  // Calculate instructor role in course for current user
  const safeInstructors = Array.isArray(instructors) ? instructors : [];
  const safeChapters = Array.isArray(chapters) ? chapters : [];
  const safeAssignments = Array.isArray(assignments) ? assignments : [];
  const safeStudents = Array.isArray(students) ? students : [];

  const isCourseInstructor = safeInstructors.some((inst) => inst?.user_id === currentUser?.id);
  const currentInstructorRole = safeInstructors.find((inst) => inst?.user_id === currentUser?.id)?.role_in_course;

  const fetchCourseData = useCallback(async () => {
    if (!Number.isInteger(courseId) || courseId < 1) {
      setError('Invalid course link. Please open the course from the course directory.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const cData = await coursesApi.getCourseById(courseId);
      const [instResult, chapResult, assignResult] = await Promise.allSettled([
        instructorsApi.getInstructors(courseId),
        chaptersApi.getChapters(courseId),
        assignmentsApi.getAssignments(courseId),
      ]);
      const failedSections: string[] = [];
      const instData = instResult.status === 'fulfilled' ? instResult.value : (failedSections.push('instructors'), []);
      const chapData = chapResult.status === 'fulfilled' ? chapResult.value : (failedSections.push('chapters'), []);
      const assignData = assignResult.status === 'fulfilled' ? assignResult.value : (failedSections.push('assignments'), []);
      if (failedSections.length) {
        setToast({ message: `Could not load ${failedSections.join(', ')}. You may not have access, or the server returned an error.`, type: 'error' });
      }

      const rawChapters = (Array.isArray(chapData) && chapData.length > 0)
        ? chapData
        : (Array.isArray(cData?.chapters) && cData.chapters.length > 0 ? cData.chapters : (Array.isArray(chapData) ? chapData : []));

      setCourse(cData);
      setInstructors(Array.isArray(instData) ? instData : []);
      setChapters(rawChapters);
      setAssignments(Array.isArray(assignData) ? assignData : []);

      // Load materials for chapters
      const matEntries = await Promise.all(rawChapters.filter(chap => chap?.id).map(async chap => {
        try { return [chap.id, await materialsApi.getMaterials(courseId, chap.id)] as const; }
        catch { return [chap.id, [] as Material[]] as const; }
      }));
      setChapterMaterials(Object.fromEntries(matEntries));

      // Fetch enrolled students if permission allows; a roster failure must
      // not blank the whole course workspace.
      if (can('students.view_course_students', { user: currentUser })) {
        try {
          setStudents(await allPages(page => enrollmentApi.getCourseStudents(courseId, {page, limit: 50})));
        } catch (rosterError) {
          setToast({ message: `Could not load enrolled students: ${String(rosterError)}`, type: 'error' });
        }
      }
    } catch (err: any) {
      setError(String(err));
    } finally {
      setIsLoading(false);
    }
  }, [courseId, currentUser]);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  // Load available staff users for assignment modal
  const fetchStaffUsers = async () => {
    try {
      setStaffUsers(await allPages(page=>usersApi.getUsers({page,limit:100})));
    } catch (e) {
      setToast({message: String(e), type: 'error'});
    }
  };

  // Doctors pick a TA by name/email from the TA-only list endpoint.
  const fetchTaUsers = async () => {
    setTaLoading(true);
    setTaError(null);
    try {
      setTaUsers(await usersApi.listTas());
    } catch (e) {
      setTaError(typeof e === 'string' ? e : 'Failed to load teaching assistants');
    } finally {
      setTaLoading(false);
    }
  };

  const handleOpenAssignModal = () => {
    if (currentUser?.role.name === 'doctor') fetchTaUsers();
    else fetchStaffUsers();
    setAssignUserId('');
    setAssignRole(currentUser?.role?.name === 'doctor' ? 'ta' : 'doctor');
    setIsAssignModalOpen(true);
  };

  const handleAssignInstructor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignUserId) return;

    setIsSubmitting(true);
    try {
      await instructorsApi.assignInstructor(courseId, {
        userId: Number(assignUserId),
        role: assignRole,
      });
      setToast({ message: 'Instructor assigned successfully', type: 'success' });
      setIsAssignModalOpen(false);
      fetchCourseData();
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Failed to assign instructor', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveInstructor = async (userId: number) => {
    try {
      await instructorsApi.removeInstructor(courseId, userId);
      setToast({ message: 'Instructor removed', type: 'success' });
      fetchCourseData();
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Failed to remove instructor', type: 'error' });
    }
  };

  const askForConfirmation = (title: string, message: string, action: () => Promise<void>) => {
    setConfirmation({ title, message, action });
  };

  const handleOpenCreateChapterModal = () => {
    setEditingChapter(null);
    setChapterOrder('1');
    setChapterTitleAr('');
    setChapterTitleEn('');
    setChapterTitle('');
    setIsChapterModalOpen(true);
  };

  const handleOpenEditChapterModal = async (row: Chapter) => {
    let chap: Chapter;
    try { chap = await chaptersApi.getChapterById(courseId,row.id); }
    catch(error) { setToast({message:String(error),type:'error'}); return; }
    setEditingChapter(chap);
    setChapterOrder(String(chap.chapter_number || chap.order || 1));
    setChapterTitleAr(chap.title_ar || chap.title || '');
    setChapterTitleEn(chap.title_en || chap.title || '');
    setIsChapterModalOpen(true);
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(chapterOrder);
    if (!Number.isInteger(num) || num < 1) {
      setToast({ message: 'Chapter number must be a positive integer (1 or higher)', type: 'error' });
      return;
    }

    const titleAr = chapterTitleAr || chapterTitle;
    const titleEn = chapterTitleEn || chapterTitle;
    if (!titleAr && !titleEn) {
      setToast({ message: 'Chapter title is required', type: 'error' });
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingChapter) {
        const updated = await chaptersApi.updateChapter(courseId, editingChapter.id, {
          chapter_number: num,
          title_ar: titleAr,
          title_en: titleEn,
          order_index: num - 1,
        });
        setToast({ message: 'Chapter updated successfully', type: 'success' });
        setChapters((prev) => prev.map((c) => (c.id === editingChapter.id ? { ...c, ...updated } : c)));
      } else {
        const createdChap = await chaptersApi.createChapter(courseId, {
          chapter_number: num,
          title_ar: titleAr,
          title_en: titleEn,
          order_index: num - 1,
        });
        setToast({ message: 'Chapter created successfully', type: 'success' });
        if (createdChap && (createdChap.id || createdChap.chapter_number)) {
          setChapters((prev) => [...prev.filter((c) => c.id !== createdChap.id), createdChap]);
        }
      }

      setIsChapterModalOpen(false);
      setEditingChapter(null);
      setChapterTitle('');
      setChapterTitleAr('');
      setChapterTitleEn('');
      setChapterOrder('1');
      setActiveTab('chapters');
      fetchCourseData();
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Operation failed', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteChapter = async (chapId: number) => {
    try {
      await chaptersApi.deleteChapter(courseId, chapId);
      setToast({ message: 'Chapter deleted', type: 'success' });
      fetchCourseData();
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Failed to delete chapter', type: 'error' });
    }
  };

  const handleOpenCreateMaterialModal = (chapId: number) => {
    setSelectedChapterId(chapId);
    setEditingMaterial(null);
    setMaterialTitle('');
    setMaterialDesc('');
    setMaterialType('pdf');
    setMaterialLink('');
    setMaterialFile(null);
    setIsMaterialModalOpen(true);
  };

  const handleOpenEditMaterialModal = async (chapId: number, row: Material) => {
    let mat: Material;
    try { mat = await materialsApi.getMaterialById(courseId,chapId,row.id); }
    catch(error) { setToast({message:String(error),type:'error'}); return; }
    setSelectedChapterId(chapId);
    setEditingMaterial({ chapterId: chapId, material: mat });
    setMaterialTitle(mat.title);
    setMaterialDesc(mat.reference_title || '');
    setMaterialType(mat.material_type || mat.type || 'pdf');
    setMaterialLink(mat.external_link || mat.reference_link || '');
    setMaterialFile(null);
    setIsMaterialModalOpen(true);
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChapterId || !materialTitle) return;
    if (!editingMaterial && materialType !== 'link' && !materialFile) {
      setToast({message:'Choose a material file to upload.',type:'error'}); return;
    }
    if (materialType === 'link' && !isValidHttpUrl(materialLink)) {
      setToast({message:'Enter a valid http(s) link for this material.',type:'error'}); return;
    }

    setIsSubmitting(true);
    try {
      if (editingMaterial) {
        const updated = await materialsApi.updateMaterial(
          courseId,
          editingMaterial.chapterId,
          editingMaterial.material.id,
          {
            title: materialTitle,
            reference_title: materialDesc,
            material_type: materialType,
            reference_link: materialLink,
          }
        );
        setToast({ message: 'Material updated successfully', type: 'success' });
        setChapterMaterials((prev) => ({
          ...prev,
          [editingMaterial.chapterId]: (prev[editingMaterial.chapterId] || []).map((m) =>
            m.id === editingMaterial.material.id ? { ...m, ...updated } : m
          ),
        }));
      } else {
        const payload: CreateMaterialParams = {
          title: materialTitle,
          reference_title: materialDesc,
          material_type: materialType,
          reference_link: materialLink,
          file: materialFile,
        };
        const createdMat = await materialsApi.createMaterial(courseId, selectedChapterId, payload);
        setToast({ message: 'Material uploaded successfully', type: 'success' });
        if (createdMat && (createdMat.id || createdMat.title)) {
          setChapterMaterials((prev) => ({
            ...prev,
            [selectedChapterId]: [
              ...(prev[selectedChapterId] || []).filter((m) => m.id !== createdMat.id),
              createdMat,
            ],
          }));
        }
      }

      setIsMaterialModalOpen(false);
      setEditingMaterial(null);
      fetchCourseData();
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Failed to save material', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMaterial = async (chapId: number, matId: number) => {
    try {
      await materialsApi.deleteMaterial(courseId, chapId, matId);
      setToast({ message: 'Material deleted', type: 'success' });
      fetchCourseData();
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Failed to delete material', type: 'error' });
    }
  };

  async function openAssignment(row?: Assignment) {
    let item: Assignment | undefined;
    try { if (row) item = await assignmentsApi.getAssignmentById(courseId,row.id); }
    catch(error) { setToast({message:String(error),type:'error'}); return; }
    setEditingAssignment(item || null);
    setAssignmentTitle(item?.title || '');
    setAssignmentDesc(item?.description || '');
    setAssignmentLink(item?.external_form_link || '');
    setAssignmentDueDate(item?.due_date ? toLocalDateTimeInputValue(new Date(item.due_date)) : '');
    setAssignmentDeliveryMethod(item?.delivery_method || 'external_link');
    setAssignmentMaxScore(String(item?.max_grade ?? 100));
    setAssignmentFile(null);
    setIsAssignmentModalOpen(true);
  }

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentTitle.trim()) return;
    const maxGrade = Number(assignmentMaxScore);
    if (!Number.isFinite(maxGrade) || maxGrade <= 0) {
      setToast({ message: 'Maximum score must be a positive number.', type: 'error' }); return;
    }
    if (assignmentDeliveryMethod === 'external_link' && !isValidHttpUrl(assignmentLink)) {
      setToast({ message: 'Enter a valid http(s) submission link.', type: 'error' }); return;
    }

    const form = e.currentTarget as HTMLFormElement;
    const dueDateField = form.elements.namedItem('due_date') as HTMLInputElement | null;
    const dueDate = dueDateField?.value || assignmentDueDate || undefined;

    setIsSubmitting(true);
    try {
      const payload: CreateAssignmentParams = {
        title: assignmentTitle,
        description: assignmentDesc,
        due_date: dueDate,
        max_grade: maxGrade,
        delivery_method: assignmentDeliveryMethod,
        external_form_link: assignmentLink,
        file: assignmentFile,
      };
      const createdAssign = editingAssignment ? await assignmentsApi.updateAssignment(courseId, editingAssignment.id, payload) : await assignmentsApi.createAssignment(courseId, payload);
      setToast({ message: 'Assignment saved', type: 'success' });
      setIsAssignmentModalOpen(false);
      setAssignmentTitle('');
      setAssignmentDesc('');
      setAssignmentFile(null);
      if (createdAssign && (createdAssign.id || createdAssign.title)) {
        setAssignments((prev) => [...prev.filter((a) => a.id !== createdAssign.id), createdAssign]);
      }
      fetchCourseData();
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Failed to create assignment', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAssignment = async (assignId: number) => {
    try {
      await assignmentsApi.deleteAssignment(courseId, assignId);
      setToast({ message: 'Assignment deleted', type: 'success' });
      fetchCourseData();
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Failed to delete assignment', type: 'error' });
    }
  };

  if (isLoading) return <LoadingState message="Loading course workspace..." />;
  if (error) return <ErrorState message={error} onRetry={fetchCourseData} />;
  if (!course) return null;

  const tabs: TabItem[] = [
    { id: 'overview', label: 'Overview', icon: <BookOpen size={16} /> },
    { id: 'instructors', label: 'Instructors', badge: instructors.length, icon: <UserCheck size={16} /> },
    ...(can('students.view_course_students', {user:currentUser}) ? [{ id: 'students', label: 'Enrolled students', badge: students.length, icon: <GraduationCap size={16} /> }] : []),
    { id: 'chapters', label: 'Chapters & Materials', badge: chapters.length, icon: <Layers size={16} /> },
    { id: 'assignments', label: 'Assignments', badge: assignments.length, icon: <FileText size={16} /> },
  ];

  const studentColumns: Column<EnrollmentRow>[] = [
    {header: 'Student', accessor: row => row.student.fullName},
    {header: 'Email', accessor: row => row.student.email},
    {header: 'Enrolled', accessor: row => new Date(row.enrolled_at).toLocaleDateString()},
  ];

  return (
    <div className="course-details-page">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header Bar */}
      <div className="course-details-header">
        <Button variant="ghost" size="sm" onClick={() => navigate('/courses')} leftIcon={<ArrowLeft size={16} />}>
          Back to Courses
        </Button>
        <div className="course-header-meta">
          <span className="course-code-badge">{course.code}</span>
          <h2 className="course-title">{course.title_ar}</h2>
          {(course.title_en || (course as any).name) && (
            <span style={{ fontSize: '16px', color: 'var(--text-muted)', fontWeight: 500 }}>
              ({course.title_en || (course as any).name})
            </span>
          )}
          <DepartmentBadge department={course.department} size="md" />
          <Badge variant={course.is_active !== false ? 'success' : 'danger'} size="md">
            {course.is_active !== false ? 'Active' : 'Inactive'}
          </Badge>
        </div>
      </div>

      {/* Workspace Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid-container">
          <div className="col-8">
            <Card>
              <CardHeader title="Course Information" />
              <CardBody>
                <div className="course-meta-grid">
                  <div className="meta-item">
                    <span className="meta-label">Course Code</span>
                    <span className="meta-val mono">{course.code}</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Title (Arabic)</span>
                    <span className="meta-val">{course.title_ar}</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Title (English)</span>
                    <span className="meta-val">{course.title_en || (course as any).name || 'N/A'}</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Department</span>
                    <span className="meta-val"><DepartmentBadge department={course.department} /></span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Academic Year</span>
                    <span className="meta-val">Year {course.academic_year || 1}</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Semester</span>
                    <span className="meta-val">Semester {course.semester || 1}</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Credit Hours</span>
                    <span className="meta-val mono">{course.credit_hours || 3} Hours</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Status</span>
                    <span className="meta-val">
                      <Badge variant={course.is_active !== false ? 'success' : 'danger'} size="sm">
                        {course.is_active !== false ? 'Active' : 'Inactive'}
                      </Badge>
                    </span>
                  </div>
                </div>

                {course.description && (
                  <div className="course-desc-box">
                    <h4>Course Description</h4>
                    <p>{course.description}</p>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          <div className="col-4">
            <Card>
              <CardHeader title="Instructors Summary" />
              <CardBody>
                {instructors.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No assigned instructors yet.</p>
                ) : (
                  <div className="instructor-mini-list">
                    {instructors.map((inst) => (
                      <div key={inst.user_id} className="instructor-mini-item">
                        <div className="inst-avatar">{inst.name?.charAt(0) || 'I'}</div>
                        <div>
                          <div className="inst-name">{inst.name}</div>
                          <RoleBadge role={inst.role_in_course} size="sm" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: INSTRUCTORS */}
      {activeTab === 'instructors' && (
        <Card>
          <CardHeader
            title="Course Instructors"
            subtitle="Doctors and Teaching Assistants assigned to this course"
            action={
              <PermissionGate
                action="instructors.assign_ta"
                context={{ isCourseInstructor, instructorRoleInCourse: currentInstructorRole }}
              >
                <Button variant="primary" size="sm" leftIcon={<Plus size={16} />} onClick={handleOpenAssignModal}>
                  Assign Instructor
                </Button>
              </PermissionGate>
            }
          />
          <CardBody>
            {instructors.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No instructors assigned to this course.</p>
            ) : (
              <div className="instructors-grid">
                {instructors.map((inst) => (
                  <div key={inst.user_id} className="instructor-card glass-panel">
                    <div className="inst-avatar-large">{inst.name?.charAt(0) || 'I'}</div>
                    <div className="inst-info">
                      <div className="inst-name-title">{inst.name}</div>
                      <div className="inst-email">{inst.assigned_at && new Date(inst.assigned_at).toLocaleDateString()}</div>
                      <div style={{ marginTop: '6px' }}>
                        <RoleBadge role={inst.role_in_course} size="sm" />
                      </div>
                    </div>
                    <PermissionGate action="instructors.assign_doctor">
                      <Button variant="outline" size="sm" onClick={async () => {
                        const role = inst.role_in_course === 'doctor' ? 'ta' : 'doctor';
                        askForConfirmation('Change instructor role', `Change this course role to ${role}?`, async () => {
                          try { await instructorsApi.updateInstructor(courseId,inst.user_id,{role}); await fetchCourseData(); }
                          catch(error) { setToast({message:String(error),type:'error'}); }
                        });
                      }}>Change role</Button>
                    </PermissionGate>
                    <PermissionGate action="instructors.remove">
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => askForConfirmation('Remove instructor', 'Remove this instructor from the course?', () => handleRemoveInstructor(inst.user_id))}
                        leftIcon={<Trash2 size={14} />}
                      >
                        Remove
                      </Button>
                    </PermissionGate>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* TAB 3: STUDENTS */}
      {activeTab === 'students' && (
        <Card>
          <CardHeader title="Enrolled Students Roster" subtitle={`Total ${students.length} students enrolled in ${course.code}`} />
          <CardBody>
            <DataTable
              columns={studentColumns}
              data={students}
              keyExtractor={(row) => row.id}
              emptyMessage="No students currently enrolled in this course"
            />
          </CardBody>
        </Card>
      )}

      {/* TAB 4: CHAPTERS & MATERIALS */}
      {activeTab === 'chapters' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="chapters-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 600 }}>Course Chapters & Learning Materials</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Organize curriculum into chapters and upload files or links</p>
            </div>

            <PermissionGate action="chapters.create" context={{isCourseInstructor}}>
              <Button variant="primary" size="sm" leftIcon={<Plus size={16} />} onClick={handleOpenCreateChapterModal}>
                Add Chapter
              </Button>
            </PermissionGate>
          </div>

          {chapters.length === 0 ? (
            <Card><CardBody><p style={{ color: 'var(--text-muted)' }}>No chapters created yet for this course.</p></CardBody></Card>
          ) : (
            chapters.map((chap) => (
              <Card key={chap.id} className="chapter-card">
                <CardHeader
                  title={`Chapter ${chap.chapter_number ?? chap.order ?? 1}: ${chap.title_ar || chap.title_en || chap.title || 'Untitled Chapter'}`}
                  subtitle={chap.title_en && chap.title_ar ? chap.title_en : (chap.description || '')}
                  action={
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <PermissionGate action="materials.create" context={{isCourseInstructor}}>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Plus size={14} />}
                          onClick={() => handleOpenCreateMaterialModal(chap.id)}
                        >
                          Add Material
                        </Button>
                      </PermissionGate>

                      <PermissionGate action="chapters.update" context={{ownerId: chap.creator?.id ?? undefined}}>
                        <Button
                          aria-label="Edit chapter" variant="ghost"
                          size="sm"
                          leftIcon={<Edit2 size={14} />}
                          onClick={() => handleOpenEditChapterModal(chap)}
                        />
                      </PermissionGate>

                      <PermissionGate action="chapters.delete" context={{ownerId: chap.creator?.id ?? undefined}}>
                        <Button
                          aria-label="Delete chapter" variant="danger"
                          size="sm"
                          leftIcon={<Trash2 size={14} />}
                          onClick={() => askForConfirmation('Delete chapter', 'Delete this chapter and its associated materials?', () => handleDeleteChapter(chap.id))}
                        />
                      </PermissionGate>
                    </div>
                  }
                />
                <CardBody>
                  {(!chapterMaterials[chap.id] || chapterMaterials[chap.id].length === 0) ? (
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No materials in this chapter.</p>
                  ) : (
                    <div className="materials-list">
                      {chapterMaterials[chap.id].map((mat) => (
                        <div key={mat.id} className="material-item">
                          <div className="material-icon">
                            <File size={18} />
                          </div>
                          <div className="material-info">
                            <div className="material-title">{mat.title}</div>
                            {mat.reference_title && <div className="material-desc">{mat.reference_title}</div>}
                            <div className="material-meta">
                              <Badge variant="secondary" size="sm">{(mat.material_type || mat.type || 'pdf').toUpperCase()}</Badge>
                              {safeHttpUrl(mat.external_link || mat.reference_link) && (
                                <a href={safeHttpUrl(mat.external_link || mat.reference_link)} target="_blank" rel="noreferrer" className="mat-link">
                                  <ExternalLink size={12} /> Open Link
                                </a>
                              )}
                              {safeHttpUrl(mat.file_url || mat.storage_url) && (
                                <a href={safeHttpUrl(mat.file_url || mat.storage_url)} target="_blank" rel="noreferrer" className="mat-link">
                                  <Download size={12} /> Download File
                                </a>
                              )}
                            </div>
                          </div>
                          <div className="material-actions" style={{ display: 'flex', gap: '4px' }}>
                            <PermissionGate action="materials.update" context={{ownerId: mat.uploader?.id ?? undefined}}>
                              <Button
                                aria-label="Edit material" variant="ghost"
                                size="sm"
                                onClick={() => handleOpenEditMaterialModal(chap.id, mat)}
                                leftIcon={<Edit2 size={14} />}
                              />
                            </PermissionGate>

                            <PermissionGate action="materials.delete" context={{ownerId: mat.uploader?.id ?? undefined}}>
                              <Button
                                aria-label="Delete material" variant="ghost"
                                size="sm"
                                onClick={() => askForConfirmation('Delete material', 'Delete this learning material?', () => handleDeleteMaterial(chap.id, mat.id))}
                                leftIcon={<Trash2 size={14} style={{ color: 'var(--danger)' }} />}
                              />
                            </PermissionGate>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardBody>
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 5: ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <Card>
          <CardHeader
            title="Course Assignments"
            subtitle="Manage student homework, lecture deliverables, and online submissions"
            action={
              <PermissionGate action="assignments.create" context={{isCourseInstructor}}>
                <Button variant="primary" size="sm" leftIcon={<Plus size={16} />} onClick={() => openAssignment()}>
                  Create Assignment
                </Button>
              </PermissionGate>
            }
          />
          <CardBody>
            {assignments.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No assignments created for this course.</p>
            ) : (
              <div className="assignments-grid">
                {assignments.map((assign) => (
                  <div key={assign.id} className="assignment-card glass-panel">
                    <div className="assign-header">
                      <h4 className="assign-title">{assign.title}</h4>
                      <Badge variant="warning" size="sm">
                        {assign.delivery_method === 'in_lecture' ? 'In Lecture' : 'External Link'}
                      </Badge>
                    </div>

                    {assign.description && <p className="assign-desc">{assign.description}</p>}

                    <div className="assign-details">
                      <div className="detail-item">
                        <Calendar size={14} /> Due: {assign.due_date ? new Date(assign.due_date).toLocaleDateString() : 'Unscheduled'}
                      </div>
                      <div className="detail-item">
                        <Award size={14} /> Max Score: {assign.max_grade} pts
                      </div>
                    </div>

                    {(safeHttpUrl(assign.assignment_file_url) || safeHttpUrl(assign.external_form_link)) && (
                      <div className="assign-links">
                        {safeHttpUrl(assign.assignment_file_url) && (
                          <a href={safeHttpUrl(assign.assignment_file_url)} target="_blank" rel="noreferrer" className="assign-attachment-link">
                            <Download size={14} /> Attachment File
                          </a>
                        )}
                        {safeHttpUrl(assign.external_form_link) && (
                          <a href={safeHttpUrl(assign.external_form_link)} target="_blank" rel="noreferrer" className="assign-attachment-link">
                            <ExternalLink size={14} /> External Link
                          </a>
                        )}
                      </div>
                    )}

                    <div className="assign-footer">
                      <PermissionGate action="assignments.update" context={{isCourseInstructor}}><Button variant="outline" size="sm" onClick={()=>openAssignment(assign)}>Edit</Button></PermissionGate>
                      <PermissionGate action="assignments.delete" context={{isCourseInstructor}}>
                        <Button
                          aria-label="Delete assignment" variant="danger"
                          size="sm"
                          onClick={() => askForConfirmation('Delete assignment', 'Delete this assignment?', () => handleDeleteAssignment(assign.id))}
                          leftIcon={<Trash2 size={14} />}
                        >
                          Delete
                        </Button>
                      </PermissionGate>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* Assign Instructor Modal */}
      <Modal isOpen={isAssignModalOpen} onClose={() => setIsAssignModalOpen(false)} title="Assign Instructor to Course">
        <form onSubmit={handleAssignInstructor} className="modal-form-stack">
          <div className="shoky-input-group">
            <label className="input-label">Select Staff Member</label>
            {currentUser?.role.name === 'doctor' ? (
              <>
                <select
                  className="shoky-input"
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  required
                  disabled={taLoading || !!taError || taUsers.length === 0}
                  aria-label="Teaching Assistant"
                >
                  <option value="">
                    {taLoading ? 'Loading teaching assistants…' : taError ? 'Could not load teaching assistants' : taUsers.length === 0 ? 'No active teaching assistants' : '-- Choose Teaching Assistant --'}
                  </option>
                  {taUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} (TA) - {u.email}
                    </option>
                  ))}
                </select>
                {taError && (
                  <button type="button" className="input-helper" onClick={fetchTaUsers} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', textDecoration: 'underline' }}>
                    {taError} — Retry
                  </button>
                )}
              </>
            ) : <select
              className="shoky-input"
              value={assignUserId}
              onChange={(e) => setAssignUserId(e.target.value)}
              required
            >
              <option value="">-- Choose Staff User --</option>
              {staffUsers.filter(u=>u.role.name === assignRole).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} ({u.role?.name?.toUpperCase()}) - {u.email}
                </option>
              ))}
            </select>}
          </div>

          <div className="shoky-input-group">
            <label htmlFor="course-role" className="input-label">Course Role</label>
            <select id="course-role"
              className="shoky-input"
              value={assignRole}
              onChange={(e) => setAssignRole(e.target.value as InstructorRole)}
              disabled={currentUser?.role?.name === 'doctor'} // Doctor can ONLY assign TA role!
            >
              {currentUser?.role?.name !== 'doctor' && <option value="doctor">Doctor</option>}
              <option value="ta">Teaching Assistant (TA)</option>
            </select>
          </div>

          <div className="modal-actions-right">
            <Button type="button" variant="outline" onClick={() => setIsAssignModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>Assign Instructor</Button>
          </div>
        </form>
      </Modal>

      {/* Create / Edit Chapter Modal */}
      <Modal isOpen={isChapterModalOpen} onClose={() => setIsChapterModalOpen(false)} title={editingChapter ? 'Edit Chapter' : 'Create New Chapter'}>
        <form onSubmit={handleSaveChapter} className="modal-form-stack">
          <Input
            label="Chapter Number (1, 2, 3...)"
            type="number"
            min={1} step={1}
            value={chapterOrder}
            onChange={(e) => setChapterOrder(e.target.value)}
            helperText="Must be a positive integer >= 1"
            required
          />
          <Input
            label="Chapter Title (Arabic) *"
            placeholder="e.g. المحاضرة الأولى / هياكل البيانات"
            value={chapterTitleAr}
            onChange={(e) => setChapterTitleAr(e.target.value)}
            required
          />
          <Input
            label="Chapter Title (English)"
            placeholder="e.g. Lecture 1 / Data Structures"
            value={chapterTitleEn}
            onChange={(e) => setChapterTitleEn(e.target.value)}
          />
          <div className="modal-actions-right">
            <Button type="button" variant="outline" onClick={() => setIsChapterModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingChapter ? 'Save Changes' : 'Create Chapter'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Upload / Edit Material Modal */}
      <Modal isOpen={isMaterialModalOpen} onClose={() => setIsMaterialModalOpen(false)} title={editingMaterial ? 'Edit Learning Material' : 'Upload Learning Material'}>
        <form onSubmit={handleSaveMaterial} className="modal-form-stack">
          <Input label="Reference title" value={materialDesc} onChange={e=>setMaterialDesc(e.target.value)} />
          <Input label="Material Title *" placeholder="e.g. Lecture 1 PDF Notes" value={materialTitle} onChange={(e) => setMaterialTitle(e.target.value)} required />
          <div className="shoky-input-group">
            <label htmlFor="material-type" className="input-label">Material Type</label>
            <select id="material-type" className="shoky-input" value={materialType} onChange={(e) => setMaterialType(e.target.value as MaterialType)}>
              <option value="pdf">PDF Document</option>
              <option value="link">External Web Link</option>
              <option value="image">Image File</option>
              <option value="document">Office Document</option>
            </select>
          </div>
          {materialType === 'link' ? (
            <Input label="External URL" type="url" placeholder="https://..." value={materialLink} onChange={(e) => setMaterialLink(e.target.value)} required />
          ) : (
            !editingMaterial && <FileUploader label="Upload Material File" file={materialFile} onFileChange={setMaterialFile}
              accept={materialType === 'pdf' ? '.pdf,application/pdf' : materialType === 'image' ? 'image/*' : '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt'}
              helperText={materialType === 'pdf' ? 'PDF up to 10MB' : materialType === 'image' ? 'Image up to 10MB' : 'PDF, Office document, or text file up to 10MB'} />
          )}
          <div className="modal-actions-right">
            <Button type="button" variant="outline" onClick={() => setIsMaterialModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingMaterial ? 'Save Changes' : 'Upload Material'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Assignment Modal */}
      <Modal isOpen={isAssignmentModalOpen} onClose={() => setIsAssignmentModalOpen(false)} title={editingAssignment ? "Edit assignment" : "Create assignment"}>
        <form onSubmit={handleCreateAssignment} className="modal-form-stack">
          <Input label="Assignment Title" placeholder="e.g. Assignment 1: Binary Trees Implementation" value={assignmentTitle} onChange={(e) => setAssignmentTitle(e.target.value)} required />
          <Input label="Description" value={assignmentDesc} onChange={e=>setAssignmentDesc(e.target.value)} />
          <Input
            name="due_date"
            label="Due Date & Time"
            type="datetime-local"
            value={assignmentDueDate}
            onChange={(e) => setAssignmentDueDate(e.target.value)}
            onInput={(e) => setAssignmentDueDate(e.currentTarget.value)}
          />
          <Input label="Maximum Score Points" type="number" min={1} step="any" value={assignmentMaxScore} onChange={(e) => setAssignmentMaxScore(e.target.value)} required />
          <div className="shoky-input-group">
            <label htmlFor="delivery-method" className="input-label">Delivery Method</label>
            <select id="delivery-method" className="shoky-input" value={assignmentDeliveryMethod} onChange={(e) => setAssignmentDeliveryMethod(e.target.value as DeliveryMethod)}>
              <option value="external_link">Online / External Link</option>
              <option value="in_lecture">In Lecture Submission</option>
            </select>
          </div>
          {assignmentDeliveryMethod === 'external_link' && (
            <Input label="Submission Link" required type="url" placeholder="https://..." value={assignmentLink} onChange={(e) => setAssignmentLink(e.target.value)} />
          )}
          <FileUploader label="Attach Assignment Prompt File (Optional)" file={assignmentFile} onFileChange={setAssignmentFile}
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,image/*" helperText="PDF, image, or Office document up to 10MB" />
          <div className="modal-actions-right">
            <Button type="button" variant="outline" onClick={() => setIsAssignmentModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>Save assignment</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!confirmation} onClose={() => setConfirmation(null)} title={confirmation?.title || 'Confirm action'} size="sm">
        <div className="modal-form-stack">
          <p>{confirmation?.message}</p>
          <div className="modal-actions-right">
            <Button type="button" variant="outline" onClick={() => setConfirmation(null)}>Cancel</Button>
            <Button type="button" variant="danger" isLoading={isSubmitting} onClick={async () => {
              if (!confirmation) return;
              setIsSubmitting(true);
              try { await confirmation.action(); setConfirmation(null); }
              finally { setIsSubmitting(false); }
            }}>Confirm</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
