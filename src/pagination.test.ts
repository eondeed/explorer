import { createMockApi } from "@eondeed/kit/mock";
import { describe, expect, it } from "vitest";
import { beforePage, firstView, navigablePages, pageNumbers, showPage } from "./pagination";

describe("列表翻页", () => {
  it("区块可从第 1 页直接到第 227 页，保留末页余数", () => {
    const first = firstView({ items: Array.from({ length: 30 }, (_, i) => 6801 - i), next_before: 6772 }, 1);
    expect(first.total).toBe(6801);
    expect(navigablePages(first)).toBe(227);
    expect(beforePage(first, 2)).toBe(6772);
    expect(beforePage(first, 227)).toBe(22);
    expect(pageNumbers(1, 227)).toEqual([1, 2, 3, 227]);
    expect(pageNumbers(113, 227)).toEqual([1, 112, 113, 114, 227]);
    expect(pageNumbers(227, 227)).toEqual([1, 225, 226, 227]);
  });

  it("一页能放下时不产生多余页，刚超过一页时保留最后一条", () => {
    for (const n of [0, 1, 29, 30]) {
      expect(navigablePages(firstView({ items: Array(n) }, 1))).toBe(1);
    }
    const first = firstView({ items: Array(30), next_before: 2 }, 1);
    expect(navigablePages(first)).toBe(2);
    expect(beforePage(first, 2)).toBe(2);
  });

  it("交易序号从零开始。追加保留已有行，翻页只展示目标页", async () => {
    const api = createMockApi({ live: false, seed: 7 });
    const first = firstView(await api.txs({ limit: 30 }), 0);
    expect(first.total).toBe(first.rows[0]!.seq + 1);
    const next = await api.txs({ before: beforePage(first, 2), limit: 30 });
    const expanded = showPage(first, 2, next, true);
    expect(expanded.start).toBe(1);
    expect(expanded.rows).toHaveLength(60);
    expect(new Set(expanded.rows.map((t) => t.txid)).size).toBe(60);
    const last = navigablePages(expanded);
    const data = await api.txs({ before: beforePage(expanded, last), limit: 30 });
    const end = showPage(expanded, last, data, false);
    expect(end.start).toBe(last);
    expect(end.rows).toEqual(data.items);
    expect(end.rows.at(-1)?.seq).toBe(0);
    expect(end.total).toBe(first.total);
  });

  it("筛选和地址记录只访问已知游标，不用总条数推算跳页位置", () => {
    const first = firstView({ items: [161, 80], next_before: 80, total: 15 }, undefined);
    expect(navigablePages(first)).toBe(2);
    expect(beforePage(first, 3)).toBeUndefined();
    const second = showPage(first, 2, { items: [62, 51], next_before: 51 }, false);
    expect(beforePage(second, 3)).toBe(51);
    const back = showPage(second, 1, first.first, false);
    expect(beforePage(back, 3)).toBe(51);
    const third = showPage(second, 3, { items: [40, 36], next_before: 36 }, false);
    const changed = showPage(third, 2, { items: [51, 40], next_before: 40 }, false);
    expect(beforePage(changed, 3)).toBe(40);
    expect(navigablePages(changed)).toBe(3);
  });

  it("未知总数时，读到末页才显示准确条数", () => {
    const first = firstView({ items: [86, 55], next_before: 55 }, undefined);
    expect(first.total).toBeUndefined();
    const last = showPage(first, 2, { items: [0] }, false);
    expect(last.total).toBe(3);
    expect(navigablePages(last)).toBe(2);
  });
});
