import type { Page } from "@eondeed/sdk";

// 区块高度从 1 开始，交易、仓单序号从 0 开始。筛选后序号不连续，只能用接口返回的游标。
export type SequenceStart = 0 | 1 | undefined;

export interface PageView<T> {
  first: Page<T>;
  base: SequenceStart;
  start: number;
  current: number;
  rows: T[];
  total?: number;
  cursors: number[];
}

export function firstView<T>(first: Page<T>, base: SequenceStart): PageView<T> {
  const { items, next_before: next } = first;
  return {
    first, base, rows: items, start: 1, current: 1,
    total: first.total ?? (next === undefined ? items.length : base === undefined ? undefined : next + items.length - base),
    cursors: next === undefined ? [] : [next],
  };
}

export function navigablePages<T>(view: PageView<T>) {
  if (!view.first.items.length || view.first.next_before === undefined) return 1;
  if (view.base === undefined || view.total === undefined) return view.cursors.length + 1;
  return Math.ceil(view.total / view.first.items.length);
}

export function beforePage<T>(view: PageView<T>, page: number) {
  const next = view.first.next_before;
  if (view.base === undefined || next === undefined) return view.cursors[page - 2];
  return next - (page - 2) * view.first.items.length;
}

export function showPage<T>(view: PageView<T>, page: number, data: Page<T>, append: boolean): PageView<T> {
  const { items, next_before: next } = data;
  const cursors = view.cursors;
  // 仓单的持有人或状态可能改变。游标变化后丢弃它之后的旧位置。
  const changed = view.base === undefined && cursors[page - 1] !== next;
  const total = next === undefined ? (page - 1) * view.first.items.length + items.length : view.total;
  return {
    ...view,
    current: page,
    start: append ? view.start : page,
    rows: append ? view.rows.concat(items) : items,
    total,
    cursors: changed ? cursors.slice(0, page - 1).concat(next ?? []) : cursors,
  };
}

// 两侧保留首尾页。中间只列当前页附近的页码，页数再多也不展开整个数组。
export function pageNumbers(current: number, last: number) {
  if (last <= 5) return Array.from({ length: last }, (_, i) => i + 1);
  const from = Math.max(1, Math.min(current - 1, last - 2));
  return [...new Set([1, from, from + 1, from + 2, last])];
}
