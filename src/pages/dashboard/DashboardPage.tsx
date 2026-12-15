import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/auth/AuthContext';
import { dashboardApi, DepartmentStats } from '@/api/dashboard';
import { StatCard } from '@/components/ui/StatCard';
import { Pagination } from '@/components/ui/Pagination';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { CoursesListPage } from '../courses/CoursesListPage';

const metrics = {
  course_count: 'Courses', student_count: 'Students', doctor_count: 'Doctors',
  ta_count: 'Teaching assistants', admin_count: 'Administrators',
  assignment_count: 'Assignments', material_count: 'Learning materials'
} as const;

function DepartmentOverview({ role }: { role: 'admin' | 'super_admin' }) {
  const query = useQuery({queryKey: ['overview', role], queryFn: ({signal}) => dashboardApi.department(role, signal)});
  if (query.isPending) return <LoadingState message="Loading department overview…" />;
  if (query.isError) return <ErrorState message={String(query.error)} onRetry={query.refetch} />;
  return <section><h2>Department overview</h2>{query.data.length === 0 && <p>No department statistics are available.</p>}
    {query.data.map((stat: DepartmentStats) => <section key={stat.department}>
      <p className="overview-caption">{stat.department.replace(/_/g, ' ')} · Updated {new Date(stat.last_updated).toLocaleString()}</p>
      <div className="metric-grid">{(Object.keys(metrics) as (keyof typeof metrics)[]).map(key =>
        stat[key] != null && <StatCard key={key} title={metrics[key]} value={stat[key]!} />)}</div>
      {stat.last_announcement && <Card><CardHeader title="Latest announcement" /><CardBody>
        <h3>{stat.last_announcement.title}</h3><p>{stat.last_announcement.message}</p>
      </CardBody></Card>}
    </section>)}</section>;
}

function TeachingOverview() {
  const [page, setPage] = useState(1);
  const query = useQuery({queryKey: ['teaching',page], queryFn: ({signal}) => dashboardApi.teaching(page,signal)});
  if (query.isPending) return <LoadingState message="Loading teaching overview…" />;
  if (query.isError) return <ErrorState message={String(query.error)} onRetry={query.refetch} />;
  return <section><h2>My teaching courses</h2><p className="overview-caption">{query.data.pagination.total} active courses</p>
    <div className="metric-grid">{query.data.items.map(c => <Card key={c.course_id}><CardBody>
      <h3><Link to={`/courses/${c.course_id}`}>{c.title_en || c.title_ar}</Link></h3>
      <p>{c.student_count} students · {c.ta_count} teaching assistants</p>
      <p>{c.assignment_count} assignments · {c.material_count} materials</p>
    </CardBody></Card>)}</div><Pagination pagination={query.data.pagination} onPageChange={setPage} /></section>;
}

export function DashboardPage() {
  const role = useAuth().user?.role.name;
  if (role === 'super_admin' || role === 'admin') return <DepartmentOverview role={role} />;
  if (role === 'doctor') return <TeachingOverview />;
  return <CoursesListPage />;
}
