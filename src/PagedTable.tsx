import type { Page } from "@eondeed/sdk";
import { DataTable, type Column } from "@eondeed/ui";
import { hashKey, useMutation, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, ChevronsDown, Ellipsis, LoaderCircle, RefreshCw, X } from "lucide-react";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { useLive, useNow } from "./api";
import { useM } from "./i18n";
import { Empty, Failed } from "./layout";
import { beforePage, firstView, navigablePages, pageNumbers, showPage, type PageView, type SequenceStart } from "./pagination";

interface Props<T> {
  queryKey: readonly ["blocks" | "txs" | "assets", ...unknown[]];
  sequenceStart?: SequenceStart;
  fetchPage: (before: number | undefined) => Promise<Page<T>>;
  columns: (now: number) => Column<T>[];
  rowKey: (row: T) => string | number;
  caption: string;
  emptyTitle: string;
  emptyHint?: string;
}

export function PagedTable<T>(props: Props<T>) {
  const { epoch } = useLive();
  // 切换筛选、地址或链时，从新的第一页开始。
  return <List key={hashKey([epoch, ...props.queryKey])} {...props} />;
}

interface Target<T> {
  source: PageView<T>;
  page: number;
  append?: boolean;
}

function List<T>({ queryKey, sequenceStart, fetchPage, columns, rowKey, caption, emptyTitle, emptyHint }: Props<T>) {
  const now = useNow();
  const m = useM().list;
  const table = useRef<HTMLDivElement>(null);
  const focusRow = useRef<number | null>(null);
  // 实时更新只跟随首页。开始浏览历史时固定第一页的游标，避免新区块移走页边界。
  const [pinned, setPinned] = useState<PageView<T> | null>(null);
  const live = useQuery({ queryKey, queryFn: () => fetchPage(undefined), enabled: !pinned });
  const view = pinned ?? (live.data && firstView(live.data, sequenceStart));
  const move = useMutation({
    gcTime: 0,
    mutationFn: async ({ source, page }: Target<T>) => {
      return page === 1 ? source.first : fetchPage(beforePage(source, page));
    },
    onSuccess: (data, { source, page, append }) => {
      if (!data.items.length) {
        // 过滤条件下的最后几条仓单可能已被转出或兑付。
        latest();
        return;
      }
      focusRow.current = append ? source.rows.length : 0;
      setPinned(showPage(source, page, data, !!append));
    },
  });

  useLayoutEffect(() => {
    const row = focusRow.current;
    if (row === null || !table.current) return;
    focusRow.current = null;
    if (row === 0) {
      table.current.focus({ preventScroll: true });
      table.current.scrollIntoView({ block: "start" });
    } else {
      // 追加时留在原滚动位置，键盘从第一条新增记录继续。
      const links = table.current.querySelectorAll<HTMLAnchorElement>(`tbody tr:nth-child(${row + 1}) a`);
      Array.from(links).find((link) => link.getClientRects().length)?.focus({ preventScroll: true });
    }
  }, [pinned]);

  if (!view && live.isError) {
    return <Failed title={m.loadError} error={live.error} onRetry={() => void live.refetch()} />;
  }

  function go(page: number, append = false) {
    if (!view || move.isPending || page < 1 || page > navigablePages(view)) return;
    setPinned(view);
    move.mutate({ source: view, page, append });
  }

  function latest() {
    move.reset();
    focusRow.current = 0;
    setPinned(null);
  }

  const last = view ? navigablePages(view) : 1;
  const from = view ? (view.start - 1) * view.first.items.length + 1 : 1;
  return (
    <>
      <div ref={table} tabIndex={-1} className="outline-none">
        <DataTable
          caption={caption}
          columns={columns(now)}
          rows={view?.rows}
          rowKey={rowKey}
          empty={<Empty title={emptyTitle} hint={emptyHint} />}
        />
      </div>
      {view && last > 1 && (
        <nav className="pager num" aria-label={m.paging} aria-busy={move.isPending}>
          <div className="pager-info">
            <span role="status" aria-atomic="true">
              {m.range(from, from + view.rows.length - 1)}
              {view.total !== undefined && <span className="ml-1"> {m.total(view.total)}</span>}
            </span>
            {pinned && (
              <button type="button" onClick={latest} disabled={move.isPending} title={m.latest} aria-label={m.latest}>
                {move.isPending && !move.variables.append ? (
                  <><LoaderCircle className="animate-spin" size={16} aria-hidden /><span>{m.loading}</span></>
                ) : (
                  <><RefreshCw size={16} aria-hidden /><span>{m.latest}</span></>
                )}
              </button>
            )}
          </div>
          {view.current < last && (
            <button type="button" className="pager-more" disabled={move.isPending} onClick={() => go(view.current + 1, true)}>
              {move.isPending && move.variables.append ? (
                <><LoaderCircle className="animate-spin" size={18} aria-hidden />{m.loading}</>
              ) : (
                <><ChevronsDown size={18} aria-hidden />{m.more[queryKey[0]]}</>
              )}
            </button>
          )}
          <PageButtons current={view.current} last={last} pending={move.isPending} go={go} />
        </nav>
      )}
      {move.isError ? (
        <Failed title={m.loadError} error={move.error} onRetry={() => move.mutate(move.variables)} />
      ) : !pinned && live.isError && (
        <Failed title={m.loadError} error={live.error} onRetry={() => void live.refetch()} />
      )}
    </>
  );
}

function PageButtons({ current, last, pending, go }: {
  current: number;
  last: number;
  pending: boolean;
  go: (page: number) => void;
}) {
  const m = useM().list;
  const [jumping, setJumping] = useState(false);
  const buttons = useRef<HTMLDivElement>(null);
  function closeJump() {
    setJumping(false);
    requestAnimationFrame(() => buttons.current?.querySelector<HTMLButtonElement>(".pager-gap")?.focus());
  }

  if (jumping && !pending) {
    return (
      <form
        className="pager-pages pager-jump"
        aria-label={m.jump}
        onKeyDown={(e) => { if (e.key === "Escape") closeJump(); }}
        onSubmit={(e) => {
          e.preventDefault();
          const page = Number(new FormData(e.currentTarget).get("page"));
          setJumping(false);
          go(page);
        }}
      >
        <input autoFocus type="number" inputMode="numeric" name="page" min={1} max={last} required
          aria-label={m.pageNumber} placeholder={m.pageNumber} />
        <span>/ {last}</span>
        <button type="submit">{m.go}</button>
        <button type="button" aria-label={m.close} onClick={closeJump}><X size={18} aria-hidden /></button>
      </form>
    );
  }

  return (
    <div className="pager-pages" ref={buttons}>
      <button type="button" disabled={pending || current === 1} onClick={() => go(current - 1)} aria-label={m.previous} title={m.previous}>
        <ChevronLeft size={19} aria-hidden />
      </button>
      {pageNumbers(current, last).map((n, i, pages) => {
        const prev = pages[i - 1] ?? 0;
        const neighbor = n !== current && n > 1 && n < last;
        const compact = last > 5 && current >= 3 && current <= last - 2 && n > 2 && n < last - 1;
        return (
          <Fragment key={n}>
            {n > prev + 1 && (
              <button type="button" className="pager-gap" disabled={pending} aria-label={m.jump} title={m.jump} onClick={() => setJumping(true)}>
                <Ellipsis size={17} aria-hidden />
              </button>
            )}
            <button
              type="button"
              aria-current={n === current ? "page" : undefined}
              aria-label={m.page(n)}
              className={neighbor && compact ? "pager-neighbor" : undefined}
              disabled={pending || n === current}
              onClick={() => go(n)}
            >
              {n}
            </button>
          </Fragment>
        );
      })}
      <button type="button" disabled={pending || current === last} onClick={() => go(current + 1)} aria-label={m.next} title={m.next}>
        <ChevronRight size={19} aria-hidden />
      </button>
    </div>
  );
}
