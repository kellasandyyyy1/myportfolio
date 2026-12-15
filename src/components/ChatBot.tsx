import * as React from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type PanInfo,
} from 'motion/react';
import {
  ArrowClockwise,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChatCircleDots,
  Check,
  Copy,
  NotePencil,
  X,
} from '@phosphor-icons/react';
import { play } from '../lib/sound';
import { TEMPLATES, sanitizeText, visibleText } from '../lib/chatFormat';
import { FADE, GLIDE, GLIDE_OUT, SPRING, SPRING_CLOSE, SPRING_ELASTIC, SPRING_SLOW, SPRING_SNAP, SPRING_STRETCH, pick } from '../lib/springs';
import { Markdown, StreamText, readStream, stripMd, type OnLink } from './chat/chatMarkdown';

/**
 * "Ask about Kellas": an AI side panel that answers from the site's own
 * content via /api/chat (Groq, server-side, with guardrails).
 *
 * Desktop: a pill launcher that morphs (shared layout, spring) into a panel
 * docked to the right edge. Mobile: a soft-touch floating button that tucks
 * itself against an edge, and morphs into a draggable bottom sheet.
 */

// TODO(copy): every string here is placeholder copy, sanitized like the bot's replies.
const RAW_COPY = {
  name: 'ask me anything',
  status: 'answers from this site only',
  greeting: 'what would you like to know about kellas?',
  launcher: 'ask kellas',
  launcherAria: 'open chat',
  placeholder: 'ask about his work, stack, or booking...',
  hint: 'enter to send, shift + enter for a new line',
  thinking: 'thinking',
  suggestions: [
    'what kind of projects has he built?',
    'what services does he offer?',
    'what is his tech stack?',
    'how do I book a call?',
  ],
};
const COPY = {
  ...RAW_COPY,
  ...Object.fromEntries(
    Object.entries(RAW_COPY).map(([k, v]) => [k, Array.isArray(v) ? v.map(sanitizeText) : sanitizeText(v)]),
  ),
} as typeof RAW_COPY;

const MAX_INPUT = 500;
const SEND_HISTORY = 10;
const STORE_KEY = 'kellas-chat:v1';
const FAB_KEY = 'kellas-chat:fab';
/** Hero entrance (~1.1s) plus the tour's auto-start window: show after both. */
const SHOW_AFTER_MS = 2400;
const MOBILE_Q = '(max-width: 639px)';
const LINE_PX = 22;
const MAX_LINES = 6;
/** Vertical padding inside the textarea (border-box), included in its height. */
const INPUT_PAD = 10;
const INPUT_MIN = LINE_PX + INPUT_PAD;
const INPUT_MAX = LINE_PX * MAX_LINES + INPUT_PAD;

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  /** The server's checked reply has replaced the streamed text. */
  final?: boolean;
  /** Stopped by the visitor before it finished: shown, but links stay inert. */
  stopped?: boolean;
  followups?: string[];
}

const uid = () => Math.random().toString(36).slice(2, 10);

function loadMessages(): Msg[] {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is Msg =>
          !!m &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          typeof m.id === 'string',
      )
      .map((m) => ({
        id: m.id,
        role: m.role,
        content: m.role === 'assistant' ? sanitizeText(m.content) : m.content,
        final: m.role === 'assistant' ? !!m.final : undefined,
        stopped: m.role === 'assistant' ? !m.final : undefined,
        followups: Array.isArray(m.followups) ? m.followups.filter((q) => typeof q === 'string').map(sanitizeText) : undefined,
      }))
      .slice(-40);
  } catch {
    return [];
  }
}

function saveMessages(msgs: Msg[]) {
  try {
    if (msgs.length) sessionStorage.setItem(STORE_KEY, JSON.stringify(msgs.slice(-40)));
    else sessionStorage.removeItem(STORE_KEY);
  } catch {
    /* storage full or blocked: the chat still works, it just won't persist */
  }
}

function useMedia(query: string) {
  const [match, setMatch] = React.useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  React.useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** Small bot mark: an ink dot with a cream spark, used in the header and beside replies. */
function BotMark({ size = 20 }: { size?: number }) {
  return (
    <span className="cb-mark" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 20 20" width={size} height={size}>
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <path
          d="M10 4.6c.5 2.6 1.4 3.6 4 4.1v.6c-2.6.5-3.5 1.5-4 4.1h-.6c-.5-2.6-1.4-3.6-4-4.1v-.6c2.6-.5 3.5-1.5 4-4.1z"
          fill="var(--cb-paper)"
        />
      </svg>
    </span>
  );
}

/* ---------------------------------------------------------- mobile fab -- */

type Side = 'left' | 'right';
const FAB = { size: 52, edge: 12, band: 80, tuck: 0.4 };

function safeInsets() {
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const v = {
    top: parseFloat(cs.paddingTop) || 0,
    right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0,
    left: parseFloat(cs.paddingLeft) || 0,
  };
  probe.remove();
  return v;
}

function loadFab(): { side: Side; top: number } {
  try {
    const v = JSON.parse(sessionStorage.getItem(FAB_KEY) ?? 'null') as { side?: unknown; top?: unknown } | null;
    if (v && (v.side === 'left' || v.side === 'right') && typeof v.top === 'number') return { side: v.side, top: v.top };
  } catch {
    /* fall through */
  }
  return { side: 'right', top: typeof window !== 'undefined' ? window.innerHeight - 160 : 500 };
}

/**
 * Soft-touch floating button (AssistiveTouch-style): drag it anywhere, it
 * springs to the nearest edge; idle, it tucks mostly off-screen at low
 * opacity; the first tap wakes it, the next one opens the chat.
 */
function MobileFab({
  onOpen,
  buttonRef,
  appear,
}: {
  onOpen: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  appear: boolean;
  key?: React.Key;
}) {
  const reduced = useReducedMotion();
  const [pos, setPos] = React.useState(loadFab);
  const [awake, setAwake] = React.useState(true);
  const [scrolling, setScrolling] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [vw, setVw] = React.useState(() => window.innerWidth);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const dragged = React.useRef(false);
  // Resting state at pointer-down: focus (which wakes it) fires before click.
  const restAtPress = React.useRef<boolean | null>(null);
  const idle = React.useRef<number | undefined>(undefined);
  const insets = React.useMemo(safeInsets, []);

  const clampTop = React.useCallback(
    (t: number) => {
      const min = FAB.band + insets.top;
      const max = window.innerHeight - FAB.band - FAB.size - insets.bottom;
      return Math.min(Math.max(t, min), Math.max(min, max));
    },
    [insets],
  );
  const leftFor = (side: Side) =>
    side === 'left' ? FAB.edge + insets.left : vw - FAB.edge - FAB.size - insets.right;

  const wake = React.useCallback(() => {
    setAwake(true);
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setAwake(false), 3000);
  }, []);

  React.useEffect(() => {
    wake();
    return () => window.clearTimeout(idle.current);
  }, [wake]);

  /* Keep it on screen through rotations and resizes. */
  React.useEffect(() => {
    const on = () => {
      setVw(window.innerWidth);
      setPos((p) => ({ ...p, top: clampTop(p.top) }));
    };
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [clampTop]);

  /* Scrolling dims it further; it settles back 400ms after scrolling stops. */
  React.useEffect(() => {
    let t: number | undefined;
    const on = () => {
      setScrolling(true);
      setAwake(false);
      window.clearTimeout(t);
      t = window.setTimeout(() => setScrolling(false), 400);
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => {
      window.removeEventListener('scroll', on);
      window.clearTimeout(t);
    };
  }, []);

  const tick = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && navigator.vibrate(10)) return;
    play('tick');
  };

  const onDragEnd = (_e: unknown, info: PanInfo) => {
    setPressed(false);
    const curLeft = leftFor(pos.side) + x.get();
    const curTop = pos.top + y.get();
    const side: Side = curLeft + FAB.size / 2 < window.innerWidth / 2 ? 'left' : 'right';
    const top = clampTop(curTop);
    const left = leftFor(side);
    // Commit the resting place to layout, then spring the offset away, so the
    // morph into the sheet always starts from where the button really is.
    flushSync(() => setPos({ side, top }));
    x.set(curLeft - left);
    y.set(curTop - top);
    const t = reduced ? { duration: 0 } : SPRING_SNAP;
    animate(x, 0, { ...t, velocity: info.velocity.x } as never);
    animate(y, 0, { ...t, velocity: info.velocity.y } as never);
    try {
      sessionStorage.setItem(FAB_KEY, JSON.stringify({ side, top }));
    } catch {
      /* fine */
    }
    tick();
    wake();
  };

  const tuckX = (side: Side) => (side === 'right' ? 1 : -1) * (FAB.edge + FAB.size * FAB.tuck);
  const resting = !awake || scrolling;
  const visual = reduced
    ? { x: 0, scale: 1, opacity: resting ? 0.35 : 1 }
    : {
        x: resting ? tuckX(pos.side) : 0,
        scale: resting ? 0.9 : pressed ? 0.94 : 1,
        opacity: scrolling ? 0.2 : resting ? 0.35 : 1,
      };

  return (
    <motion.button
      ref={buttonRef}
      type="button"
      className="cb-fab"
      aria-label={COPY.launcherAria}
      aria-expanded={false}
      aria-controls="cb-panel"
      style={{ left: leftFor(pos.side), top: pos.top, x, y }}
      drag
      dragMomentum={false}
      dragElastic={0}
      onDragStart={() => {
        dragged.current = true;
        setAwake(true);
        window.clearTimeout(idle.current);
      }}
      onDragEnd={onDragEnd}
      onPointerDown={() => {
        restAtPress.current = resting;
        setPressed(true);
      }}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onFocus={wake}
      onClick={() => {
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        const wasResting = restAtPress.current ?? resting;
        restAtPress.current = null;
        if (wasResting) wake();
        else onOpen();
      }}
      initial={appear ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: FADE }}
      transition={FADE}
    >
      <motion.span
        className="cb-fab-visual"
        style={{ borderRadius: 26 }}
        animate={visual}
        transition={reduced ? FADE : resting ? SPRING_SLOW : SPRING}
      >
        <ChatCircleDots size={24} weight="fill" aria-hidden="true" />
      </motion.span>
    </motion.button>
  );
}

/* ------------------------------------------------------ desktop launcher -- */

/**
 * Icon-only ink circle. On hover (or keyboard focus) it stretches open and the
 * label pops in letter by letter on an elastic spring.
 */
function LauncherPill({
  buttonRef,
  onOpen,
  appear,
  spin,
  reduced,
}: {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  onOpen: () => void;
  appear: boolean;
  spin: boolean;
  reduced: boolean;
  key?: React.Key;
}) {
  const [hot, setHot] = React.useState(false);
  const chars = Array.from(COPY.launcher);
  return (
    <motion.button
      ref={buttonRef}
      type="button"
      className={`cb-pill${hot ? ' is-hot' : ''}`}
      aria-label={COPY.launcherAria}
      aria-expanded={false}
      aria-controls="cb-panel"
      onClick={onOpen}
      onHoverStart={() => setHot(true)}
      onHoverEnd={() => setHot(false)}
      onFocus={(e) => {
        if ((e.target as HTMLElement).matches(':focus-visible')) setHot(true);
      }}
      onBlur={() => setHot(false)}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: appear ? 12 : 0 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduced ? { opacity: 0, transition: FADE } : { opacity: 0, scale: 0.85, transition: GLIDE_OUT }}
      whileTap={reduced ? undefined : { scale: 0.94 }}
      transition={pick(reduced, GLIDE)}
    >
      <motion.span
        className="cb-pill-icon"
        initial={spin && !reduced ? { rotate: -90, scale: 0.6, opacity: 0 } : false}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        transition={SPRING}
      >
        <ChatCircleDots size={20} weight="fill" aria-hidden="true" />
      </motion.span>
      <motion.span
        className="cb-pill-label"
        aria-hidden="true"
        initial={false}
        animate={{ width: hot ? 'auto' : 0 }}
        transition={reduced ? FADE : hot ? SPRING_STRETCH : { ...SPRING, stiffness: 420, damping: 40 }}
      >
        <motion.span
          className="cb-pill-chars"
          initial={false}
          animate={hot ? 'show' : 'hide'}
          variants={{ show: { transition: { staggerChildren: 0.028, delayChildren: 0.04 } }, hide: {} }}
        >
          {chars.map((c, i) => (
            <motion.span
              key={i}
              className="cb-pill-char"
              variants={
                reduced
                  ? { show: { opacity: 1, transition: FADE }, hide: { opacity: 0, transition: FADE } }
                  : {
                      show: { opacity: 1, y: 0, scale: 1, rotate: 0, transition: SPRING_ELASTIC },
                      hide: { opacity: 0, y: 9, scale: 0.6, rotate: 10, transition: { duration: 0.12 } },
                    }
              }
            >
              {c === ' ' ? '\u00a0' : c}
            </motion.span>
          ))}
        </motion.span>
      </motion.span>
    </motion.button>
  );
}

/* -------------------------------------------------------------- panel -- */

const section = (i: number) => ({
  hidden: { opacity: 0, y: 8 },
  in: { opacity: 1, y: 0, transition: { ...GLIDE, duration: 0.4, delay: 0.1 + i * 0.04 } },
  out: { opacity: 0, y: 0, transition: { duration: 0.1 } },
});
const sectionReduced = {
  hidden: { opacity: 0 },
  in: { opacity: 1, transition: FADE },
  out: { opacity: 0, transition: { duration: 0.1 } },
};

export function ChatBot({ onBookCall }: { onBookCall: () => void }) {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const mobile = useMedia(MOBILE_Q);

  const [ready, setReady] = React.useState(false);
  const [tourOn, setTourOn] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [kbElsewhere, setKbElsewhere] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [closing, setClosing] = React.useState(false);
  /** False when a drag dismissed the sheet: it slides away instead of morphing. */
  const [morph, setMorph] = React.useState(true);
  const [messages, setMessages] = React.useState<Msg[]>(loadMessages);
  const [streaming, setStreaming] = React.useState(false);
  const [waiting, setWaiting] = React.useState(false);
  const [streamId, setStreamId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [input, setInput] = React.useState('');
  const [atBottom, setAtBottom] = React.useState(true);
  const [copied, setCopied] = React.useState<string | null>(null);
  const [inputH, setInputH] = React.useState(INPUT_MIN);

  const launcherRef = React.useRef<HTMLButtonElement | null>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const mirrorRef = React.useRef<HTMLTextAreaElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const stick = React.useRef(true);
  const shownOnce = React.useRef(false);
  const wasOpen = React.useRef(false);
  /** Messages that should pop in (new this session), cleared once they have. */
  const fresh = React.useRef(new Set<string>());
  const sheetY = useMotionValue(0);
  const sheetDrag = React.useRef<object | null>(null);

  /* ---- when to show the launcher ---- */
  React.useEffect(() => {
    const t = window.setTimeout(() => setReady(true), SHOW_AFTER_MS);
    const html = document.documentElement;
    const syncTour = () => setTourOn(html.classList.contains('it-tour-on'));
    syncTour();
    const moTour = new MutationObserver(syncTour);
    moTour.observe(html, { attributes: true, attributeFilter: ['class'] });
    // The mobile nav menu is mounted only while it's open.
    let raf = 0;
    const syncMenu = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setMenuOpen(!!document.getElementById('mobile-menu')));
    };
    const moMenu = new MutationObserver(syncMenu);
    moMenu.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(t);
      moTour.disconnect();
      moMenu.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  /* On-screen keyboard open for a field outside the chat (mobile): hide the button. */
  React.useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => {
      const a = document.activeElement as HTMLElement | null;
      const typing = !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
      const inChat = !!a && !!panelRef.current?.contains(a);
      setKbElsewhere(typing && !inChat && vv.height < window.innerHeight * 0.75);
    };
    vv.addEventListener('resize', on);
    document.addEventListener('focusin', on);
    document.addEventListener('focusout', on);
    return () => {
      vv.removeEventListener('resize', on);
      document.removeEventListener('focusin', on);
      document.removeEventListener('focusout', on);
    };
  }, []);

  const hidden = !ready || tourOn || (mobile && (menuOpen || kbElsewhere));
  const empty = messages.length === 0 && !streaming && !error;

  React.useEffect(() => {
    if (!streaming) saveMessages(messages);
  }, [messages, streaming]);

  /* ---- open / close ---- */
  const openChat = () => {
    setMorph(true);
    sheetY.set(0);
    setOpen(true);
  };

  const closeChat = React.useCallback(
    (viaDrag = false) => {
      abortRef.current?.abort();
      if (viaDrag) {
        // Drop the shared layoutId first (an exiting element keeps its last
        // props), so the sheet leaves downward instead of flying back up.
        setMorph(false);
        requestAnimationFrame(() => setOpen(false));
        return;
      }
      // Contents fade out first (100ms), then the panel springs into the launcher.
      setClosing(true);
      window.setTimeout(
        () => {
          setClosing(false);
          setOpen(false);
        },
        reduced ? 0 : 100,
      );
    },
    [reduced],
  );

  React.useEffect(() => {
    if (hidden && open) closeChat();
  }, [hidden, open, closeChat]);

  /* Esc closes from anywhere, even after focus has left the panel. */
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]:not(#cb-panel)')) return;
      e.preventDefault();
      closeChat();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, closeChat]);

  /* Focus in on open, back to the launcher on close. */
  React.useEffect(() => {
    if (open) {
      wasOpen.current = true;
      const id = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 140);
      return () => window.clearTimeout(id);
    }
    if (wasOpen.current) {
      const id = requestAnimationFrame(() => launcherRef.current?.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  /* Mobile sheet: ride above the keyboard, lock the page behind. */
  React.useEffect(() => {
    if (!open || !mobile) return;
    const vv = window.visualViewport;
    const panel = panelRef.current;
    const fit = () => {
      if (!panel || !vv) return;
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      panel.style.setProperty('--cb-kb', `${kb}px`);
      panel.style.setProperty('--cb-vvh', `${vv.height}px`);
    };
    fit();
    vv?.addEventListener('resize', fit);
    vv?.addEventListener('scroll', fit);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      vv?.removeEventListener('resize', fit);
      vv?.removeEventListener('scroll', fit);
      document.body.style.overflow = prev;
    };
  }, [open, mobile]);

  /* ---- scrolling: stick to the bottom unless the visitor scrolls up ---- */
  const onListScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    stick.current = bottom;
    setAtBottom(bottom);
  };

  React.useLayoutEffect(() => {
    const el = listRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages, waiting, error, open]);

  const jumpToLatest = () => {
    const el = listRef.current;
    if (!el) return;
    stick.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  };

  /* ---- composer height: measured on a hidden mirror, then sprung ---- */
  React.useLayoutEffect(() => {
    const m = mirrorRef.current;
    if (!m) return;
    m.value = input || ' ';
    setInputH(Math.min(Math.max(m.scrollHeight, INPUT_MIN), INPUT_MAX));
  }, [input, open, mobile]);

  React.useEffect(() => () => abortRef.current?.abort(), []);

  /* ---- talking to /api/chat ---- */
  const request = React.useCallback(async (history: Msg[]) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setError(null);
    setStreaming(true);
    setWaiting(true);

    const replyId = uid();
    fresh.current.add(replyId);
    let got = false;
    const payload = history
      .filter((m) => m.content.trim())
      .slice(-SEND_HISTORY)
      // Earlier replies go back in their full format, FOLLOWUPS included,
      // so the model keeps seeing the shape it should answer in.
      .map(({ role, content, followups }) => ({
        role,
        content: role === 'assistant' && followups?.length ? `${content}\n\nFOLLOWUPS: ${followups.join(' | ')}` : content,
      }));

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: payload }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        let message = TEMPLATES.error;
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) message = sanitizeText(j.error);
        } catch {
          /* keep the generic message */
        }
        setError(message);
        return;
      }
      setMessages((ms) => [...ms, { id: replyId, role: 'assistant', content: '' }]);
      setStreamId(replyId);
      const end = await readStream(
        res,
        (t) => {
          if (!got) {
            got = true;
            setWaiting(false);
            play('glock');
          }
          setMessages((ms) => ms.map((m) => (m.id === replyId ? { ...m, content: m.content + t } : m)));
        },
        (r) => {
          // The server's checked reply replaces what streamed in.
          setMessages((ms) =>
            ms.map((m) =>
              m.id === replyId
                ? { ...m, content: sanitizeText(r.text), followups: r.followups.map(sanitizeText), final: true }
                : m,
            ),
          );
        },
      );
      if (end === 'error' || !got) setError(TEMPLATES.error);
    } catch {
      if (!ctrl.signal.aborted) setError(TEMPLATES.error);
    } finally {
      // Stopped or failed mid-way: keep what arrived, but its links stay inert.
      setMessages((ms) =>
        ms
          .filter((m) => !(m.id === replyId && !m.content.trim()))
          .map((m) => (m.id === replyId && !m.final ? { ...m, stopped: true } : m)),
      );
      if (abortRef.current === ctrl) {
        abortRef.current = null;
        setStreaming(false);
        setWaiting(false);
        setStreamId(null);
      }
    }
  }, []);

  const send = (text: string) => {
    const content = text.trim().slice(0, MAX_INPUT);
    if (!content || streaming) return;
    play('tick');
    const msg: Msg = { id: uid(), role: 'user', content };
    fresh.current.add(msg.id);
    const next = [...messages, msg];
    stick.current = true;
    setMessages(next);
    setInput('');
    inputRef.current?.focus({ preventScroll: true });
    void request(next);
  };

  const stop = () => abortRef.current?.abort();

  const retry = () => {
    const lastUser = messages.map((m) => m.role).lastIndexOf('user');
    if (lastUser < 0) return;
    const history = messages.slice(0, lastUser + 1);
    setMessages(history);
    void request(history);
  };

  const newChat = () => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setInput('');
    inputRef.current?.focus();
  };

  const copy = async (m: Msg) => {
    try {
      await navigator.clipboard.writeText(stripMd(visibleText(m.content)));
      setCopied(m.id);
      window.setTimeout(() => setCopied((c) => (c === m.id ? null : c)), 1400);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  const onLink: OnLink = (kind, to, e) => {
    if (kind === 'external' || kind === 'mail') return;
    e.preventDefault();
    if (kind === 'book') {
      closeChat();
      onBookCall();
      return;
    }
    navigate(to);
    if (mobile) closeChat();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  };

  /* Esc closes; Tab stays inside the panel. */
  const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !panelRef.current) return;
    const nodes = panelRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
    );
    const f: HTMLElement[] = [];
    nodes.forEach((el) => {
      if (el.offsetParent !== null) f.push(el);
    });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) {
      e.preventDefault();
      f[f.length - 1].focus();
    } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
      e.preventDefault();
      f[0].focus();
    }
  };

  /* Mobile sheet drag: follow the finger, dismiss past 30% or on a fast flick. */
  // Window listeners (not pointer capture) so a stray pointercancel or lost
  // capture can't end the gesture early or read as a flick.
  const startSheetDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!e.isPrimary || e.button > 0 || (e.target as HTMLElement).closest('button, a, textarea')) return;
    e.preventDefault(); // no text selection or native drag-and-drop to cancel the pointer
    sheetY.stop();
    const d = { id: e.pointerId, y0: e.clientY - sheetY.get(), y: e.clientY, t: e.timeStamp, v: 0 };
    sheetDrag.current = d;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== d.id) return;
      const dy = ev.clientY - d.y0;
      // Downward follows 1:1; upward barely gives (rubber band).
      sheetY.set(dy < 0 ? dy * 0.04 : dy);
      const dt = ev.timeStamp - d.t;
      if (dt > 0) d.v = 0.7 * ((ev.clientY - d.y) / dt) * 1000 + 0.3 * d.v;
      d.y = ev.clientY;
      d.t = ev.timeStamp;
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== d.id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      sheetDrag.current = null;
      // A cancel, or a finger that paused before lifting, is not a flick.
      const v = ev.type === 'pointercancel' || ev.timeStamp - d.t > 80 ? 0 : d.v;
      const h = panelRef.current?.offsetHeight ?? 600;
      if (sheetY.get() > h * 0.3 || v > 800) {
        void animate(sheetY, h + 40, { ...SPRING_CLOSE, velocity: v } as never).then(() => closeChat(true));
      } else {
        void animate(sheetY, 0, { ...SPRING, velocity: v } as never);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  const canSend = !!input.trim() && !streaming;
  const appear = !shownOnce.current;
  if (!hidden) shownOnce.current = true;
  const v = (i: number) => (reduced ? sectionReduced : section(i));
  const phase = closing ? 'out' : 'in';
  const lastIdx = messages.length - 1;

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id="cb">
        <AnimatePresence initial={false}>
          {!open && !hidden && mobile && (
            <MobileFab key="fab" onOpen={openChat} buttonRef={launcherRef} appear={appear} />
          )}
          {!open && !hidden && !mobile && (
            <LauncherPill
              key="pill"
              buttonRef={launcherRef}
              onOpen={openChat}
              appear={appear}
              spin={wasOpen.current}
              reduced={!!reduced}
            />
          )}

          {open && (
            <motion.div
              key="panel"
              ref={panelRef}
              id="cb-panel"
              className={`cb-panel${mobile ? ' is-sheet' : ''}`}
              role="dialog"
              aria-modal={mobile ? 'true' : 'false'}
              aria-labelledby="cb-title"
              aria-describedby="cb-status"
              onKeyDown={onPanelKeyDown}
              style={
                mobile
                  ? { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, y: sheetY }
                  : { borderRadius: 20, transformOrigin: '100% 60%' }
              }
              // A smooth glide, no morph or overshoot: the panel slides in from
              // the right on desktop; the sheet rises from the bottom on mobile.
              initial={
                reduced
                  ? { opacity: 0 }
                  : mobile
                    ? { y: typeof window === 'undefined' ? 800 : window.innerHeight }
                    : { opacity: 0, x: 32, scale: 0.985 }
              }
              animate={mobile ? { y: 0, opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
              exit={
                reduced
                  ? { opacity: 0, transition: FADE }
                  : mobile
                    ? morph
                      ? { y: typeof window === 'undefined' ? 800 : window.innerHeight, transition: GLIDE_OUT }
                      : { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, x: 24, scale: 0.985, transition: GLIDE_OUT }
              }
              transition={pick(reduced, GLIDE)}
            >
              <motion.div layout className="cb-inner">
                {/* Header */}
                <motion.header
                  className="cb-head"
                  variants={v(0)}
                  initial="hidden"
                  animate={phase}
                  onPointerDown={mobile ? startSheetDrag : undefined}
                >
                  {mobile && <span className="cb-handle" aria-hidden="true" />}
                  <BotMark size={24} />
                  <div className="cb-head-text">
                    <h2 id="cb-title" className="cb-title">
                      {COPY.name}
                    </h2>
                    <p id="cb-status" className="cb-status">
                      <span className="cb-status-dot" aria-hidden="true" />
                      {COPY.status}
                    </p>
                  </div>
                  <button type="button" className="cb-icon-btn" aria-label="New chat" title="New chat" onClick={newChat}>
                    <NotePencil size={17} aria-hidden="true" />
                  </button>
                  <button type="button" className="cb-icon-btn" aria-label="Close chat" onClick={() => closeChat()}>
                    <motion.span
                      style={{ display: 'grid' }}
                      initial={reduced ? false : { rotate: 90, scale: 0.6 }}
                      animate={{ rotate: 0, scale: 1 }}
                      transition={{ ...SPRING, delay: 0.08 }}
                    >
                      <X size={17} aria-hidden="true" />
                    </motion.span>
                  </button>
                </motion.header>

                {/* Body: centered greeting when empty, the conversation otherwise. */}
                <motion.div className={`cb-body${empty ? ' is-empty' : ''}`} variants={v(1)} initial="hidden" animate={phase}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    {empty && (
                      <motion.div
                        key="greeting"
                        className="cb-greeting-wrap"
                        exit={{ opacity: 0, scale: 0.96, transition: pick(reduced, SPRING_CLOSE) }}
                      >
                        <BotMark size={32} />
                        <p className="cb-greeting">{COPY.greeting}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {!empty && (
                    <div
                      ref={listRef}
                      className="cb-list"
                      role="log"
                      aria-live="polite"
                      aria-busy={streaming}
                      aria-label="Conversation"
                      onScroll={onListScroll}
                    >
                      {messages.map((m, i) => {
                        const isNew = fresh.current.has(m.id);
                        const done = () => fresh.current.delete(m.id);
                        if (m.role === 'user') {
                          return (
                            <motion.div
                              key={m.id}
                              className="cb-user"
                              initial={isNew ? (reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 6 }) : false}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              transition={pick(reduced, SPRING)}
                              onAnimationComplete={done}
                            >
                              <span className="sr-only">You: </span>
                              {m.content}
                            </motion.div>
                          );
                        }
                        const live = m.id === streamId && streaming && !m.final;
                        const last = i === lastIdx;
                        return (
                          <motion.div
                            key={m.id}
                            className="cb-turn"
                            initial={isNew ? { opacity: 0 } : false}
                            animate={{ opacity: 1 }}
                            transition={FADE}
                            onAnimationComplete={done}
                          >
                            <BotMark size={20} />
                            <div className="cb-bot">
                              {live ? (
                                <StreamText text={visibleText(m.content)} caret />
                              ) : (
                                <Markdown text={sanitizeText(visibleText(m.content))} onLink={onLink} live={!!m.final} />
                              )}
                              {!live && (
                                <div className="cb-actions">
                                  <button
                                    type="button"
                                    className="cb-act"
                                    aria-label={copied === m.id ? 'Copied' : 'Copy reply'}
                                    title="Copy"
                                    onClick={() => void copy(m)}
                                  >
                                    {copied === m.id ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                                  </button>
                                  {last && !streaming && (
                                    <button type="button" className="cb-act" aria-label="Retry" title="Retry" onClick={retry}>
                                      <ArrowClockwise size={14} aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              )}
                              {m.final && last && !streaming && (m.followups?.length ?? 0) > 0 && (
                                <ul className="cb-chips cb-followups" aria-label="Follow-up questions">
                                  {m.followups!.map((q, qi) => (
                                    <motion.li
                                      key={q}
                                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      transition={reduced ? FADE : { ...SPRING, delay: 0.08 + qi * 0.05 }}
                                    >
                                      <button type="button" className="cb-chip" onClick={() => send(q)}>
                                        <ArrowRight size={13} weight="bold" aria-hidden="true" />
                                        {q}
                                      </button>
                                    </motion.li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}

                      {waiting && (
                        <div className="cb-turn cb-thinking" role="status">
                          <BotMark size={20} />
                          <span className="cb-shimmer">{COPY.thinking}</span>
                        </div>
                      )}

                      {error && (
                        <div className="cb-error" role="alert">
                          <p>{error}</p>
                          <button type="button" className="cb-retry" onClick={retry}>
                            try again
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <AnimatePresence>
                    {!empty && !atBottom && (
                      <motion.button
                        key="jump"
                        type="button"
                        className="cb-jump"
                        aria-label="Jump to latest message"
                        onClick={jumpToLatest}
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.8, transition: SPRING_CLOSE }}
                        transition={pick(reduced, SPRING)}
                      >
                        <ArrowDown size={15} weight="bold" aria-hidden="true" />
                      </motion.button>
                    )}
                  </AnimatePresence>
                </motion.div>

                {/* Composer: centered under the greeting when empty, docked at the bottom after. */}
                <motion.div
                  layout="position"
                  className={`cb-dock${empty ? ' is-empty' : ''}`}
                  variants={v(2)}
                  initial="hidden"
                  animate={phase}
                  transition={pick(reduced, SPRING)}
                >
                  <form
                    className="cb-composer"
                    onSubmit={(e) => {
                      e.preventDefault();
                      send(input);
                    }}
                  >
                    <label htmlFor="cb-input" className="sr-only">
                      Your question
                    </label>
                    <motion.textarea
                      id="cb-input"
                      ref={inputRef}
                      className="cb-input"
                      rows={1}
                      maxLength={MAX_INPUT}
                      placeholder={COPY.placeholder}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={onKeyDown}
                      animate={{ height: inputH }}
                      transition={pick(reduced, SPRING)}
                      style={{ overflowY: inputH >= INPUT_MAX ? 'auto' : 'hidden' }}
                    />
                    <textarea ref={mirrorRef} className="cb-input cb-mirror" rows={1} tabIndex={-1} aria-hidden="true" readOnly />
                    <AnimatePresence>
                      {(canSend || streaming) && (
                        <motion.button
                          key="send"
                          type={streaming ? 'button' : 'submit'}
                          className={`cb-send${streaming ? ' is-stop' : ''}`}
                          aria-label={streaming ? 'Stop' : 'Send'}
                          onClick={streaming ? stop : undefined}
                          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4, transition: SPRING_CLOSE }}
                          transition={pick(reduced, SPRING)}
                        >
                          {streaming ? <span className="cb-stop" aria-hidden="true" /> : <ArrowUp size={16} weight="bold" aria-hidden="true" />}
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </form>
                  <AnimatePresence initial={false}>
                    {messages.length === 0 && (
                      <motion.p key="hint" className="cb-hint" exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                        {COPY.hint}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <AnimatePresence mode="popLayout" initial={false}>
                    {empty && (
                      <motion.ul
                        key="chips"
                        className="cb-chips cb-starters"
                        aria-label="Suggested questions"
                        exit={{ opacity: 0, scale: 0.96, transition: pick(reduced, SPRING_CLOSE) }}
                      >
                        {COPY.suggestions.map((q, i) => (
                          <motion.li
                            key={q}
                            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={reduced ? FADE : { ...SPRING, delay: 0.2 + i * 0.05 }}
                          >
                            <button type="button" className="cb-chip" onClick={() => send(q)}>
                              <ArrowRight size={13} weight="bold" aria-hidden="true" />
                              {q}
                            </button>
                          </motion.li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </LayoutGroup>
    </MotionConfig>
  );
}
