import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server, lists, permissions, validation, format;
before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
  lists = await server.ssrLoadModule('/src/utils/pagination.ts');
  permissions = await server.ssrLoadModule('/src/auth/permissions.ts');
  validation = await server.ssrLoadModule('/src/utils/validation.ts');
  format = await server.ssrLoadModule('/src/utils/format.ts');
});
after(async () => { await server?.close(); });

test('roster extracts enrollments and uses the service total', () => {
  const row = { id: 10, student: { id: 42 } };
  const result = lists.normalizePaginatedResponse({ results: [row], currentPage: 2, totalItems: 21, totalPages: 3 });
  assert.deepEqual(result.items, [row]);
  assert.equal(result.pagination.total, 21);
  assert.equal(result.pagination.page, 2);
});

test('list adapter accepts indexed Nest results and rejects an unexpected envelope', () => {
  assert.deepEqual(lists.normalizeArrayResponse({0:{user_id:17}}), [{user_id:17}]);
  assert.deepEqual(lists.normalizeArrayResponse(null), []);
  assert.throws(() => lists.normalizeArrayResponse({message:'unexpected'}));
});

test('filtering uses later source pages before paginating the matches', async () => {
  const rows = await lists.allPages(async page => ({items:[page],pagination:{page,limit:1,totalPages:3,total:3}}));
  assert.deepEqual(lists.pageOf(rows.filter(n=>n>1),2,1).items,[3]);
});

test('staff deletion and self modification stay unavailable to a super administrator', () => {
  const user={id:1,role:{name:'super_admin'}};
  assert.equal(permissions.can('users.delete',{user,targetUser:{id:2,role:{name:'doctor'}}}),false);
  assert.equal(permissions.can('users.update',{user,targetUser:user}),false);
  assert.equal(permissions.can('users.delete',{user,targetUser:{id:2,role:{name:'student'}}}),true);
});

test('chapter creation requires an instructor and course editing requires the creator', () => {
  const user={id:7,role:{name:'doctor'}};
  assert.equal(permissions.can('chapters.create',{user,isCourseInstructor:false}),false);
  assert.equal(permissions.can('courses.update',{user,course:{creator:{id:6}}}),false);
  assert.equal(permissions.can('courses.update',{user,course:{creator:{id:7}}}),true);
});

test('API-supplied links only render as http(s) hrefs', () => {
  assert.equal(validation.safeHttpUrl('https://example.com/x'), 'https://example.com/x');
  assert.equal(validation.safeHttpUrl(' http://example.com '), 'http://example.com');
  assert.equal(validation.safeHttpUrl('javascript:alert(1)'), undefined);
  assert.equal(validation.safeHttpUrl('JaVaScRiPt:alert(1)'), undefined);
  assert.equal(validation.safeHttpUrl('data:text/html,<script>alert(1)</script>'), undefined);
  assert.equal(validation.safeHttpUrl('//evil.example/x'), undefined);
  assert.equal(validation.safeHttpUrl(''), undefined);
  assert.equal(validation.safeHttpUrl(null), undefined);
});

test('assignment due date survives an edit-save round trip in local time', () => {
  const local = new Date(2027, 0, 10, 12, 30); // local wall clock
  const field = format.toLocalDateTimeInputValue(local);
  assert.equal(field, '2027-01-10T12:30');
  assert.equal(new Date(field).getTime(), local.getTime());
  assert.equal(format.toLocalDateTimeInputValue(new Date('invalid')), '');
});

test('allPages stops at a sane page cap and pageOf reports at least one page', async () => {
  let calls = 0;
  const rows = await lists.allPages(async page => {
    calls++;
    return { items: [page], pagination: { page, limit: 1, totalPages: 100000, total: 100000 } };
  });
  assert.equal(calls, 500);
  assert.equal(rows.length, 500);
  assert.equal(lists.pageOf([], 1, 10).pagination.totalPages, 1);
});
