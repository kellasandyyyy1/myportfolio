/**
 * One spring vocabulary for the chat UI (motion/react, already in the
 * project). Damping ratios are noted so the feel is easy to reason about:
 * zeta = damping / (2 * sqrt(stiffness * mass)).
 */
import type { Transition } from 'motion/react';

/** Enter and settle: zeta ~0.98, critically damped, so nothing bounces. */
export const SPRING: Transition = { type: 'spring', stiffness: 300, damping: 34, mass: 1 };

/** Panel open: a long ease-out glide (iOS sheet curve), no overshoot. */
export const GLIDE: Transition = { type: 'tween', duration: 0.46, ease: [0.32, 0.72, 0, 1] };

/** Panel close: quicker, easing away. */
export const GLIDE_OUT: Transition = { type: 'tween', duration: 0.24, ease: [0.4, 0, 0.7, 0.2] };

/** Launcher label width: zeta ~0.55, a soft elastic stretch. */
export const SPRING_STRETCH: Transition = { type: 'spring', stiffness: 420, damping: 22, mass: 1 };

/** Launcher letters: zeta ~0.4, bouncy and quick. */
export const SPRING_ELASTIC: Transition = { type: 'spring', stiffness: 560, damping: 15, mass: 0.6 };

/** Close and exit: stiffer and critically damped, so it's snappy with no overshoot. */
export const SPRING_CLOSE: Transition = { type: 'spring', stiffness: 380, damping: 39, mass: 1 };

/** Edge snap for the floating button: zeta ~0.74, a soft bounce. */
export const SPRING_SNAP: Transition = { type: 'spring', stiffness: 260, damping: 24, mass: 1 };

/** Idle tuck: slow and soft, roughly a 600ms feel. */
export const SPRING_SLOW: Transition = { type: 'spring', stiffness: 90, damping: 18, mass: 1 };

/** prefers-reduced-motion: opacity only. */
export const FADE: Transition = { duration: 0.15, ease: 'linear' };

/** Picks the reduced-motion fade when asked. */
export const pick = (reduced: boolean | null, t: Transition): Transition => (reduced ? FADE : t);
