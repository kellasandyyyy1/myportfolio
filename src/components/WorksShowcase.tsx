import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Transition,
} from 'motion/react';
import { WORKS, workPath, type WorkProject } from '../data/projects';

/**
 * "my works" as an arch of screenshots, one column per project, over a single
 * block of centred text. Hovering or focusing a project springs its column
 * wider, tips the shot toward the pointer, and turns the text into that
 * project's details. Clicking opens its page. On touch the first tap shows
 * the details and the second opens the page.
 *
 * Phones get the same tiles as a staggered three-column grid, laid out in CSS.
 */

/** Drop of a column's first tile in px, by its distance from the nearest edge. */
const DROPS = [96, 50, 104, 56, 84, 54];
const dropFor = (i: number) => DROPS[Math.min(i, WORKS.length - 1 - i) % DROPS.length];
/** Columns this close to either edge carry a second shot, framing the text. */
const EDGE = 2;
const TILT = 9;
/**
 * With a project showing, another takes over only once the pointer has slowed
 * down on it for this long (ms), so crossing a neighbour on the way to the
 * links is ignored however long the trip takes.
 */
const SWITCH_DELAY = 110;
/** Pointer travel per event, in px, that still counts as passing through. */
const PASSING = 5;

const ELASTIC: Transition = { type: 'spring', visualDuration: 0.45, bounce: 0.38 };
const TILT_SPRING = { stiffness: 260, damping: 14, mass: 0.7 };
const INSTANT: Transition = { duration: 0 };

interface TileProps {
  project: WorkProject;
  src: string;
  /** The extra shot of a project already linked above it: mouse only. */
  repeat?: boolean;
  active: boolean;
  onActivate: () => void;
  onHover: () => void;
  onUnhover: () => void;
  onOpen: () => void;
}

const Tile: React.FC<TileProps> = ({ project, src, repeat, active, onActivate, onHover, onUnhover, onOpen }) => {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateY = useSpring(x, TILT_SPRING);
  const rotateX = useSpring(y, TILT_SPRING);
  /** A touch on a project that isn't showing yet only selects it. */
  const selectOnly = React.useRef(false);

  const settle = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <Link
      to={workPath(project)}
      state={{ fromWorks: true }}
      className={`ws-tile${repeat ? ' is-repeat' : ''}`}
      aria-label={project.title}
      aria-hidden={repeat || undefined}
      tabIndex={repeat ? -1 : undefined}
      draggable={false}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onHover()}
      onPointerDown={(e) => {
        selectOnly.current = e.pointerType !== 'mouse' && !active;
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        if (!active && Math.abs(e.movementX) + Math.abs(e.movementY) > PASSING) onHover();
        if (reduce) return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set(((e.clientX - r.left) / r.width - 0.5) * 2 * TILT);
        y.set(((e.clientY - r.top) / r.height - 0.5) * -2 * TILT);
      }}
      onPointerLeave={() => {
        settle();
        onUnhover();
      }}
      onFocus={onActivate}
      onClick={(e) => {
        if (selectOnly.current) {
          selectOnly.current = false;
          e.preventDefault();
          onActivate();
          return;
        }
        onOpen();
      }}
    >
      <motion.span
        className="ws-shot"
        style={{ rotateX, rotateY }}
        initial={false}
        animate={{ scale: active ? 1.04 : 1, y: active ? -6 : 0 }}
        transition={reduce ? INSTANT : ELASTIC}
      >
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          style={project.focusX === undefined ? undefined : { objectPosition: `${project.focusX}% 0` }}
        />
      </motion.span>
    </Link>
  );
};

export function WorksShowcase({ onOpen, onBrowseAll }: { onOpen: () => void; onBrowseAll: () => void }) {
  const reduce = useReducedMotion();
  const [slug, setSlug] = React.useState<string | null>(null);
  const project = WORKS.find((p) => p.slug === slug) ?? null;

  const timer = React.useRef<number | undefined>(undefined);
  const show = (next: string | null) => {
    window.clearTimeout(timer.current);
    setSlug(next);
  };
  const hover = (next: string) => {
    if (!slug) return show(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSlug(next), SWITCH_DELAY);
  };
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div
      className={`ws${project ? ' has-active' : ''}`}
      // Held while the pointer is anywhere in the block, so the details' own
      // links can be reached; a finger lifting shouldn't clear them.
      onPointerLeave={(e) => e.pointerType === 'mouse' && show(null)}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) show(null);
      }}
      onKeyDown={(e) => e.key === 'Escape' && show(null)}
    >
      <h2 className="sr-only">my works</h2>

      <div className="ws-columns">
        {WORKS.map((p, i) => {
          const active = p.slug === slug;
          const second = i < EDGE || i >= WORKS.length - EDGE ? p.gallery?.[0] : undefined;
          const tile = {
            project: p,
            active,
            onActivate: () => show(p.slug),
            onHover: () => hover(p.slug),
            onUnhover: () => window.clearTimeout(timer.current),
            onOpen,
          };
          return (
            <motion.div
              key={p.slug}
              className={`ws-col${active ? ' is-active' : ''}${second ? ' is-edge' : ''}`}
              style={{ '--drop': `${dropFor(i)}px` } as React.CSSProperties}
              initial={false}
              animate={{ flexGrow: active ? 2 : 1 }}
              transition={reduce ? INSTANT : ELASTIC}
            >
              <motion.div
                className="ws-rise"
                initial={reduce ? false : { y: 70, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  type: 'spring',
                  visualDuration: 0.6,
                  bounce: 0.3,
                  delay: Math.abs(i - (WORKS.length - 1) / 2) * 0.05,
                }}
              >
                <span className="ws-ghost" aria-hidden="true" />
                <Tile {...tile} src={p.cover} />
                {second && <Tile {...tile} src={second} repeat />}
                <span className="ws-line" aria-hidden="true" />
              </motion.div>
            </motion.div>
          );
        })}
      </div>

      <div className="ws-centre">
        <AnimatePresence initial={false}>
          <motion.div
            key={slug ?? 'intro'}
            className="ws-text"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 22, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={reduce ? { duration: 0.12 } : { ...ELASTIC, opacity: { duration: 0.2 } }}
          >
            {project ? (
              <>
                <p className="ws-kicker">{project.tags.join(', ')}</p>
                <h3 className="ws-title">{project.title}</h3>
                {project.summary && <p className="ws-copy">{project.summary}</p>}
                <div className="ws-actions">
                  <Link className="text-link" to={workPath(project)} state={{ fromWorks: true }} onClick={onOpen}>
                    <span className="text-link-label">view project</span>{' '}
                    <span className="text-link-arrow" aria-hidden="true">↗</span>
                  </Link>
                  {project.liveUrl && (
                    <a className="text-link" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                      <span className="text-link-label">live site</span>{' '}
                      <span className="text-link-arrow" aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="ws-title" aria-hidden="true">
                  my works
                </p>
                <p className="ws-copy">Pick a screenshot to see what it is, then open it for the full story.</p>
                <div className="ws-actions">
                  <button type="button" className="text-link" onClick={onBrowseAll}>
                    <span className="text-link-label">browse all</span>{' '}
                    <span className="text-link-arrow" aria-hidden="true">↗</span>
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
