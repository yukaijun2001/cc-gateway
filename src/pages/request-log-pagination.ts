import type { LogCursor, RequestLog, RequestLogResult } from './request-log-types.ts';

const identity = (row: RequestLog) => row.id || row.trace_id;

/** Validate progress before committing a page: duplicates must never make a
 * successful HTTP response look like an unresponsive load-more action. */
export function mergeRequestLogPage(current: RequestLog[], page: RequestLogResult, previous: LogCursor | null) {
  if (!page || !Array.isArray(page.items) || page.items.some(row => !row || !identity(row))
    || page.cursor != null && (typeof page.cursor.id !== 'string' || !page.cursor.id || typeof page.cursor.createdAt !== 'string' || !Number.isFinite(Date.parse(page.cursor.createdAt)))) {
    throw new Error('日志分页数据格式异常，请重新加载后重试');
  }
  const cursor = page.cursor ?? null;
  if (previous && cursor) {
    const nextAt = Date.parse(cursor.createdAt), previousAt = Date.parse(previous.createdAt);
    if (nextAt > previousAt || nextAt === previousAt && cursor.id >= previous.id) throw new Error('日志分页游标未前进，请重新加载后重试');
  }
  const items = previous ? [...current] : [];
  const seen = new Set(items.map(identity));
  const added: RequestLog[] = [];
  for (const row of page.items) if (!seen.has(identity(row))) { seen.add(identity(row)); added.push(row); }
  if (previous && !added.length && (page.items.length > 0 || cursor)) throw new Error('接口没有返回新的日志，请重新加载后重试');
  return { items: [...items, ...added], cursor, added: added.length, firstAddedId: added[0] ? identity(added[0]) : null };
}
