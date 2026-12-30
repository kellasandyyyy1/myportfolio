import * as React from 'react';
import { GithubLogo } from '@phosphor-icons/react';

/**
 * GitHub contributions, set straight on the page: the year's total set large, four
 * figures worked out from the same days, and a calendar of rounded squares in
 * the page's own ink, stronger with activity. Picking a month dims the rest of
 * the year and turns the total into that month's.
 *
 * If the data can't be loaded the calendar stays empty and says so; it never
 * draws made-up activity.
 */

const GITHUB_PROFILE_URL = 'https://github.com/kellasandyyyy1';
const GITHUB_HANDLE = '@kellasandyyyy1';
const ROWS = 7; // one row per weekday, Sunday on top, like GitHub's calendar
const FULL_WEEKS = 53;
const MOBILE_MAX = 767;
const MOBILE_CELL = 16;
const DAY_GUTTER = 36; // room for the weekday names, desktop only
const WEEKDAYS = [
  { row: 1, label: 'Mon' },
  { row: 3, label: 'Wed' },
  { row: 5, label: 'Fri' },
];

interface ContributionDay {
  date: string;
  count: number;
}

interface Contributions {
  total: number;
  days: ContributionDay[];
}

interface Cell extends ContributionDay {
  col: number;
  row: number;
  level: number;
  /** "2026-03", to match a day to its month. */
  month: string;
}

interface Month {
  key: string;
  col: number;
  label: string;
}

const parseDay = (date: string) => new Date(`${date}T00:00:00`);
const longDay = (date: string) =>
  parseDay(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const shortDay = (date: string) => parseDay(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const plural = (n: number, word: string) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

/** GitHub-style levels: 0 for none, then quartiles of the days that had any. */
function levelsFor(days: ContributionDay[]) {
  const active = days.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p: number) => active[Math.min(active.length - 1, Math.floor(p * active.length))] ?? 0;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  return days.map((d) => (d.count <= 0 ? 0 : d.count <= q1 ? 1 : d.count <= q2 ? 2 : d.count <= q3 ? 3 : 4));
}

/** Days into week columns. */
function layoutCells(days: ContributionDay[]): { cells: Cell[]; cols: number } {
  if (days.length === 0) return { cells: [], cols: FULL_WEEKS };
  const firstDow = parseDay(days[0].date).getDay();
  const levels = levelsFor(days);
  const cells = days.map((d, i) => ({
    ...d,
    col: Math.floor((i + firstDow) / ROWS),
    row: (i + firstDow) % ROWS,
    level: levels[i],
    month: d.date.slice(0, 7),
  }));
  return { cells, cols: Math.ceil((days.length + firstDow) / ROWS) };
}

/** One label per month, over the first week column that starts in it. */
function layoutMonths(cells: Cell[]): Month[] {
  const months: Month[] = [];
  let lastCol = -1;
  for (const c of cells) {
    if (c.col === lastCol) continue;
    lastCol = c.col;
    if (months[months.length - 1]?.key === c.month) continue;
    months.push({
      key: c.month,
      col: c.col,
      label: parseDay(c.date).toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  // A sliver of a month at the start would collide with the next label.
  if (months.length > 1 && months[1].col - months[0].col < 3) months.shift();
  return months;
}

function statsFor(days: ContributionDay[]) {
  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // Today may simply not have started yet, so an empty today doesn't end a streak.
  let current = 0;
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  for (; i >= 0 && days[i].count > 0; i--) current++;
  const best = days.reduce((top, d) => (d.count > top.count ? d : top), days[0]);
  return { longest, current, best, active: days.filter((d) => d.count > 0).length };
}

export function GithubSection() {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const [data, setData] = React.useState<Contributions | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [box, setBox] = React.useState({ width: 0, mobile: false });
  const [active, setActive] = React.useState<number | null>(null);
  const [month, setMonth] = React.useState<string | null>(null);
  const [shown, setShown] = React.useState(false);

  useFetchContributions(setData, setFailed);

  React.useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const measure = () => setBox({ width: el.clientWidth, mobile: window.innerWidth <= MOBILE_MAX });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { cells, cols } = React.useMemo(() => layoutCells(data?.days ?? []), [data]);
  const months = React.useMemo(() => layoutMonths(cells), [cells]);
  const stats = React.useMemo(() => (data && data.days.length ? statsFor(data.days) : null), [data]);

  // The full year fits on desktop; phones keep a tappable size and scroll.
  const { mobile } = box;
  const gutter = mobile ? 0 : DAY_GUTTER;
  const cell = mobile ? MOBILE_CELL : Math.max(8, (box.width - gutter) / cols);
  const gap = Math.max(2, cell * 0.2);
  const size = cell - gap;
  const width = cols * cell - gap;
  const height = ROWS * cell - gap;

  // The weeks fade in once, left to right, when the calendar is first seen.
  React.useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !data) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [data]);

  // Phones open on the most recent week.
  React.useEffect(() => {
    const el = scrollerRef.current;
    if (el && mobile) el.scrollLeft = el.scrollWidth;
  }, [mobile, width]);

  // Grouped by week and memoised, so hovering a day never redraws the year.
  const calendar = React.useMemo(() => {
    const weeks: Cell[][] = Array.from({ length: cols }, () => []);
    if (cells.length) cells.forEach((c) => weeks[c.col].push(c));
    return weeks.map((week, col) => (
      <g key={col} className="gh-week" style={{ '--c': col } as React.CSSProperties}>
        {(cells.length ? week : Array.from({ length: ROWS }, (_, row) => ({ row, level: 0, month: '' }))).map((c) => (
          <rect
            key={c.row}
            className={`gh-day l${c.level}${month && c.month !== month ? ' is-dim' : ''}`}
            x={col * cell}
            y={c.row * cell}
            width={size}
            height={size}
            rx={size * 0.26}
          />
        ))}
      </g>
    ));
  }, [cells, cols, cell, size, month]);

  const monthDays = month ? cells.filter((c) => c.month === month) : [];
  const total = month ? monthDays.reduce((sum, c) => sum + c.count, 0) : data?.total;
  const caption = month
    ? `contributions in ${parseDay(`${month}-01`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`
    : 'contributions in the last year';

  const day = active !== null ? cells[active] : undefined;

  const cellAt = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) / cell);
    const row = Math.floor((e.clientY - rect.top) / cell);
    const i = cells.findIndex((c) => c.col === col && c.row === row);
    return i >= 0 ? i : null;
  };

  // Arrows walk the days: left/right a week, up/down a day.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setActive(null);
      setMonth(null);
      return;
    }
    const steps: Record<string, number> = { ArrowLeft: -ROWS, ArrowRight: ROWS, ArrowUp: -1, ArrowDown: 1 };
    // Only the calendar itself, not the month buttons inside it.
    if (!(e.key in steps) || !cells.length || e.target !== e.currentTarget) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(cells.length - 1, (active ?? cells.length - 1) + steps[e.key]));
    setActive(next);
    const el = scrollerRef.current;
    const x = cells[next].col * cell;
    if (el && (x < el.scrollLeft + cell * 3 || x > el.scrollLeft + el.clientWidth - cell * 3)) {
      el.scrollLeft = x - el.clientWidth / 2;
    }
  };

  const figures = [
    { label: 'Current streak', value: stats && plural(stats.current, 'day') },
    { label: 'Longest streak', value: stats && plural(stats.longest, 'day') },
    { label: 'Active days', value: stats && stats.active.toLocaleString('en-US') },
    {
      label: 'Busiest day',
      value: stats && (stats.best.count > 0 ? shortDay(stats.best.date) : 'none yet'),
      note: stats && stats.best.count > 0 ? stats.best.count.toLocaleString('en-US') : null,
    },
  ];

  return (
    <div className="gh">
      <div className="gh-head">
        <span className="gh-id">
          <GithubLogo weight="fill" size={20} aria-hidden="true" />
          <span className="gh-title font-cal">github</span>
          <span className="gh-handle">{GITHUB_HANDLE}</span>
        </span>
        <a className="text-link" href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">
          <span className="text-link-label">open profile</span> <span className="text-link-arrow" aria-hidden="true">↗</span>
        </a>
      </div>

      <div className="gh-summary">
        <p className="gh-total" aria-live="polite">
          {!failed && <span className="gh-total-n">{total === undefined ? '–' : total.toLocaleString('en-US')}</span>}
          <span className="gh-total-label">
            {failed ? 'activity isn’t loading right now. it’s all on my profile.' : caption}
          </span>
        </p>
        {!failed && (
          <dl className="gh-figures">
            {figures.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>
                  {f.value ?? '–'}
                  {f.note && <span className="gh-note"> · {f.note}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div
        ref={scrollerRef}
        className={`gh-scroll${mobile ? ' is-scroll' : ''}`}
        role="group"
        tabIndex={data ? 0 : -1}
        aria-label={data ? 'Contribution calendar. Use the arrow keys to move between days.' : 'Contribution calendar'}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
      >
        <div
          className={`gh-sheet${shown ? ' is-in' : ''}${data ? ' has-data' : ''}`}
          style={{ width, marginLeft: gutter }}
        >
          <div className="gh-months">
            {months.map((m) => (
              <button
                key={m.key}
                type="button"
                className="gh-month"
                style={{ left: m.col * cell }}
                aria-pressed={month === m.key}
                aria-label={`Show only ${parseDay(`${m.key}-01`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`}
                onClick={() => setMonth((cur) => (cur === m.key ? null : m.key))}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="gh-grid" style={{ height }}>
            {!mobile &&
              WEEKDAYS.map((w) => (
                <span key={w.label} className="gh-weekday" aria-hidden="true" style={{ top: w.row * cell + size / 2 }}>
                  {w.label}
                </span>
              ))}
            <svg
              className="gh-svg"
              width={width}
              height={height}
              aria-hidden="true"
              onPointerMove={(e) => e.pointerType === 'mouse' && setActive(cellAt(e))}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
              onClick={(e) => setActive(cellAt(e as unknown as React.PointerEvent<SVGSVGElement>))}
            >
              {calendar}
              {day && (
                <rect
                  className="gh-ring"
                  x={day.col * cell - 1.5}
                  y={day.row * cell - 1.5}
                  width={size + 3}
                  height={size + 3}
                  rx={size * 0.26 + 1.5}
                />
              )}
            </svg>
            {day && (
              <span
                className="gh-tip"
                role="status"
                // Anchored to whichever side keeps it on the page; below the
                // day on the top rows, above it elsewhere.
                data-align={day.col < 8 ? 'start' : day.col > cols - 9 ? 'end' : 'center'}
                data-below={day.row < 3 ? '' : undefined}
                style={{ left: day.col * cell + size / 2, top: day.row < 3 ? day.row * cell + size : day.row * cell }}
              >
                <strong>{day.count === 0 ? 'No contributions' : plural(day.count, 'contribution')}</strong>
                <span>{longDay(day.date)}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="gh-foot" hidden={failed}>
        {month ? (
          <button type="button" className="gh-reset" onClick={() => setMonth(null)}>
            show full year
          </button>
        ) : (
          <span>{data ? 'pick a month to focus on it' : ''}</span>
        )}
        <span className="gh-legend" aria-hidden="true">
          less
          <svg width={74} height={12}>
            {[0, 1, 2, 3, 4].map((l) => (
              <rect key={l} className={`gh-day l${l}`} x={l * 15.5} width={12} height={12} rx={3} />
            ))}
          </svg>
          more
        </span>
      </div>
    </div>
  );
}

function useFetchContributions(setData: (d: Contributions) => void, setFailed: (f: boolean) => void) {
  React.useEffect(() => {
    let live = true;
    fetch('/api/github-contributions')
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then((payload: Contributions) => {
        if (!live) return;
        if (!Array.isArray(payload?.days)) throw new Error('bad shape');
        // The API pads the first and last weeks with dateless days; drop them.
        setData({ total: payload.total, days: payload.days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date)) });
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [setData, setFailed]);
}
