import {useState} from 'react';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {notificationsApi} from '@/api/notifications';
import {Card, CardHeader, CardBody} from '@/components/ui/Card';
import {Button} from '@/components/ui/Button';
import {Pagination} from '@/components/ui/Pagination';
import {ErrorState} from '@/components/ui/ErrorState';

export function Inbox() {
  const [page, setPage] = useState(1);
  const cache = useQueryClient();
  const inbox = useQuery({queryKey:['notifications','inbox',page], queryFn:({signal})=>notificationsApi.list(page,signal)});
  const read = useMutation({mutationFn:(id:number | 'all') => id === 'all' ? notificationsApi.markAllRead() : notificationsApi.markRead(id),
    onSuccess:()=>cache.invalidateQueries({queryKey:['notifications']})});
  return <Card><CardHeader title="Inbox" action={<Button variant="outline" onClick={()=>inbox.refetch()} disabled={inbox.isFetching}>Refresh</Button>} />
    <CardBody>
      {inbox.isPending && <p>Loading notifications…</p>}
      {inbox.isError && <ErrorState message={String(inbox.error)} onRetry={inbox.refetch}/>}
      {read.isError && <p role="alert">{String(read.error)}</p>}
      {inbox.data && <>
        {inbox.data.pagination.total > 0 && <Button variant="outline" disabled={read.isPending} onClick={()=>read.mutate('all')}>Mark all as read</Button>}
        {inbox.data.items.length === 0 && <p>Your inbox is empty.</p>}
        {inbox.data.items.map(item=><article className="notification-row" key={item.id}>
          <h3>{item.title}</h3><p>{item.message}</p>
          {item.is_read ? <small>Read</small> : <Button variant="outline" size="sm" disabled={read.isPending} onClick={()=>read.mutate(item.id)}>Mark as read</Button>}
        </article>)}
        <Pagination pagination={inbox.data.pagination} onPageChange={setPage}/>
      </>}
    </CardBody></Card>;
}
