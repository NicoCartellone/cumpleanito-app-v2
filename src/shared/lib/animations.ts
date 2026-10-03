import { motion, HTMLMotionProps } from 'framer-motion';

// Page transition variants
export const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

export const pageTransition = {
  initial: 'initial',
  animate: 'animate',
  exit: 'exit',
  variants: pageVariants,
  transition: { duration: 0.3, ease: 'easeOut' },
};

// Stagger container for lists
export const staggerContainer = {
  initial: 'initial',
  animate: 'animate',
  variants: {
    initial: { opacity: 0 },
    animate: {
      opacity: 1,
      transition: { staggerChildren: 0.05 },
    },
  },
};

export const staggerItem = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: 'easeOut' },
};

// Micro-interaction variants
export const hoverScale = {
  whileHover: { scale: 1.02 },
  whileTap: { scale: 0.98 },
};

export const tapScale = {
  whileTap: { scale: 0.95 },
};

export const pulseHover = {
  whileHover: { scale: 1.05 },
};

export const rotateHover = {
  whileHover: { rotate: 180 },
};

// Slide in from sides
export const slideInFromLeft = {
  initial: { opacity: 0, x: -30 },
  animate: { opacity: 1, x: 0 },
  transition: { duration: 0.4, ease: 'easeOut' },
};

export const slideInFromRight = {
  initial: { opacity: 0, x: 30 },
  animate: { opacity: 1, x: 0 },
  transition: { duration: 0.4, ease: 'easeOut' },
};

export const slideInFromBottom = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: 'easeOut' },
};

export const slideInFromTop = {
  initial: { opacity: 0, y: -30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: 'easeOut' },
};

// Fade in/out
export const fadeIn = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2 },
};

export const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: 'easeOut' },
};

// Modal/Dialog animations
export const modalVariants = {
  initial: { opacity: 0, scale: 0.95, y: 20 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.95, y: 20 },
};

export const overlayVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

// Toast animations
export const toastVariants = {
  initial: { opacity: 0, x: 300, scale: 0.9 },
  animate: { opacity: 1, x: 0, scale: 1 },
  exit: { opacity: 0, x: 300, scale: 0.9 },
  transition: { duration: 0.3, ease: 'easeOut' },
};

// List stagger
export const listVariants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

export const listItemVariants = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 },
  transition: { duration: 0.3, ease: 'easeOut' },
};

// Card hover
export const cardHover = {
  initial: { y: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
  whileHover: {
    y: -4,
    boxShadow: '0 12px 24px rgba(0,0,0,0.15)',
    transition: { duration: 0.2 },
  },
};

// Button press
export const buttonPress = {
  whileTap: { scale: 0.96 },
};

// Input focus
export const inputFocus = {
  whileFocus: { scale: 1.01, borderColor: 'hsl(var(--primary))' },
};

// Checkbox/radio
export const checkVariants = {
  initial: { scale: 0, rotate: -45 },
  animate: { scale: 1, rotate: 0 },
  transition: { type: 'spring', stiffness: 260, damping: 20 },
};

// Shake for errors
export const shake = {
  animate: { x: [0, -10, 10, -10, 10, 0] },
  transition: { duration: 0.5, ease: 'easeInOut' },
};

// Progress ring
export const progressRingVariants = {
  initial: { pathLength: 0 },
  animate: { pathLength: 1 },
  transition: { duration: 1, ease: 'easeOut' },
};

// Type for motion components
export type MotionProps = HTMLMotionProps<'div'>;

// Helper to create motion components with default transitions
export function createMotionComponent<T extends keyof JSX.IntrinsicElements>(
  component: T,
  defaultVariants: any = fadeIn
) {
  return motion(component as any, { variants: defaultVariants });
}
