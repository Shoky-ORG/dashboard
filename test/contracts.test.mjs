import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let server, lists, permissions;
before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  lists = await server.ssrLoadModule('/src/utils/pagination.ts');
  permissions = await server.ssrLoadModule('/src/auth/permissions.ts');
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
