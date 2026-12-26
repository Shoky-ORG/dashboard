import { Inbox } from './Inbox';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/AuthContext';
import { can } from '@/auth/permissions';
import React, { useState } from 'react';
import { notificationsApi, SendNotificationParams } from '@/api/notifications';
import { coursesApi } from '@/api/courses';
import { allPages } from '@/utils/pagination';
import { NotificationType, NotificationTargetType } from '@/types/api';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toast } from '@/components/ui/Toast';
import { Send } from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const {user} = useAuth();
  const cache = useQueryClient();
  const [first,setFirst] = useState('');
  const [last,setLast] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<NotificationType>('general');
  const [targetType, setTargetType] = useState<NotificationTargetType>('all');
  const [courseId, setCourseId] = useState<string>('');
  const [studentNumbersInput, setStudentNumbersInput] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const canSend = can('notifications.send', {user});
  // Courses are known by their code (e.g. CS401), not numeric IDs, so the
  // course target is picked from a dropdown showing "CODE — Title".
  const coursesQuery = useQuery({
    queryKey: ['courses', 'notification-targets'],
    queryFn: async () => {
      const rows = await allPages((page) => coursesApi.getCourses({ page, limit: 50 }));
      return rows.sort((a, b) => a.code.localeCompare(b.code));
    },
    enabled: canSend && targetType === 'course_specific',
  });

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      setToast({ message: 'Notification Title and Message are required.', type: 'error' });
      return;
    }

    const parsedStudentNumbers = studentNumbersInput
      ? [...new Set(studentNumbersInput.split(',').map((s) => s.trim()).filter(Boolean))]
      : undefined;

    if (targetType === 'course_specific' && !courseId) {
      setToast({message:'Choose a course by its code.',type:'error'}); return;
    }
    if (targetType === 'specific_users' && (!parsedStudentNumbers?.length || parsedStudentNumbers.length > 500)) {
      setToast({message:'Enter between 1 and 500 student numbers.',type:'error'}); return;
    }
    if (targetType === 'student_range') {
      const from = Number(first), to = Number(last);
      if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from) {
        setToast({message:'Enter a valid student number range (first number must not exceed the last).',type:'error'}); return;
      }
    }
    // A broadcast cannot be unsent; confirm the audience explicitly.
    const audience = targetType === 'all' ? 'ALL system users'
      : targetType === 'course_specific' ? 'students enrolled in the selected course'
      : targetType === 'student_range' ? `student numbers ${first} to ${last}`
      : `${parsedStudentNumbers?.length} specific student(s)`;
    if (!window.confirm(`Send "${title.trim()}" to ${audience}? This cannot be undone.`)) return;
    setIsSubmitting(true);
    try {
      const payload: SendNotificationParams = {
        title: title.trim(),
        message: message.trim(),
        type,
        target_type: targetType,
        course_id: targetType === 'course_specific' ? Number(courseId) : undefined,
        student_numbers: targetType === 'specific_users' ? parsedStudentNumbers : undefined,
        from_student_number: targetType === 'student_range' ? Number(first) : undefined,
        to_student_number: targetType === 'student_range' ? Number(last) : undefined,
      };

      await notificationsApi.sendNotification(payload);
      await cache.invalidateQueries({queryKey:['notifications']});
      setToast({ message: 'Notification sent.', type: 'success' });
      setTitle('');
      setMessage('');
      setStudentNumbersInput('');
    } catch (err: any) {
      setToast({ message: typeof err === 'string' ? err : 'Failed to send notification', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px', margin: '0 auto' }}>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <h2>Notifications</h2>
      <Inbox />
      {canSend && <Card>
        <CardHeader title="Broadcast New Notification" subtitle="Configure notification content, target audience, and type" />
        <CardBody>
          <form onSubmit={handleSendNotification} className="modal-form-stack">
            <Input
              label="Notification Title"
              placeholder="e.g. Midterm Exam Schedule Announcement"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div className="shoky-input-group">
              <label htmlFor="message-content" className="input-label">Message Content</label>
              <textarea id="message-content"
                className="shoky-input"
                rows={4}
                style={{ height: 'auto', paddingTop: '8px' }}
                placeholder="Enter detailed message text..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="shoky-input-group">
                <label htmlFor="notification-type" className="input-label">Notification Type</label>
                <select id="notification-type"
                  className="shoky-input"
                  value={type}
                  onChange={(e) => setType(e.target.value as NotificationType)}
                >
                  <option value="general">General</option>
                  <option value="announcement">Announcement</option>
                  <option value="course">Course Update</option>
                  <option value="assignment">Assignment Alert</option>
                  <option value="grade">Grade Release</option>
                  <option value="system">System Notice</option>
                </select>
              </div>

              <div className="shoky-input-group">
                <label htmlFor="target-audience" className="input-label">Target Audience</label>
                <select id="target-audience"
                  className="shoky-input"
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as NotificationTargetType)}
                >
                  <option value="all">All System Users</option>
                  <option value="course_specific">Enrolled Course Students</option>
                  <option value="student_range">Student number range</option>
                  <option value="specific_users">Specific Student Numbers</option>
                </select>
              </div>
            </div>

            {targetType === 'course_specific' && (
              <div className="shoky-input-group">
                <label htmlFor="notification-course" className="input-label">Course</label>
                <select id="notification-course"
                  className="shoky-input"
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  required
                  disabled={coursesQuery.isLoading || coursesQuery.isError || !coursesQuery.data?.length}
                >
                  <option value="">
                    {coursesQuery.isLoading ? 'Loading courses…'
                      : coursesQuery.isError ? 'Could not load courses'
                      : coursesQuery.data?.length ? 'Choose a course by code'
                      : 'No courses available'}
                  </option>
                  {coursesQuery.data?.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.title_en || course.title_ar}
                    </option>
                  ))}
                </select>
                {coursesQuery.isError
                  ? <span className="input-error-msg">Failed to load the course list. <button type="button" onClick={() => coursesQuery.refetch()} style={{ background: 'none', border: 'none', padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>Retry</button></span>
                  : <span className="input-helper-msg">The notification goes to students enrolled in the selected course.</span>}
              </div>
            )}

            {targetType === 'student_range' && <>
              <Input label="First student number" type="number" min={1} value={first} onChange={e=>setFirst(e.target.value)} required />
              <Input label="Last student number" type="number" min={Number(first)||1} value={last} onChange={e=>setLast(e.target.value)} required />
            </>}
            {targetType === 'specific_users' && (
              <Input
                label="Student Numbers (Comma-Separated)"
                placeholder="e.g. 2024001, 2024002, 2024015"
                value={studentNumbersInput}
                onChange={(e) => setStudentNumbersInput(e.target.value)}
                helperText="Enter exact student numbers separated by commas"
                required
              />
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
              <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting} leftIcon={<Send size={18} />}>
                Broadcast Notification
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>}
    </div>
  );
};
