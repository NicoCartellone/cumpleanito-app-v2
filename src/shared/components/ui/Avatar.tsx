import { useState } from 'react';

interface AvatarProps {
  /** Image URL. May legitimately be null, empty, or point at a dead file. */
  src?: string | null;
  /** Used to derive the initial letter fallback. */
  name?: string | null;
  /** Preferred over the initial. Person rows carry an emoji, groups a folder. */
  emoji?: string | null;
  alt?: string;
  /**
   * Sizing AND shape. The caller is the single source of both.
   *
   * This must not be merged with a `h-full w-full` default: `object-cover`
   * needs a box to fill, but if the base declares a size and the caller
   * declares another, whichever Tailwind emits last wins and the other is
   * silently ignored. A `w-full` that beat a caller's `w-10` made the image
   * fill its flex row and push the rest of the text out of the card.
   */
  className?: string;
}

/**
 * Circular image with a graceful fallback chain: url -> emoji -> initial -> 🙂.
 *
 * The failure state stores the URL that broke rather than a boolean. A boolean
 * latches: if `src` later changes to a fresh, working URL the component would
 * stay on the fallback forever. Comparing `failedUrl !== src` lets a new URL
 * retry on its own, with no effect to reset.
 *
 * The fallback is rendered in place rather than hidden, so a slow or partially
 * loaded image never shows an empty hole.
 */
export default function Avatar({
  src,
  name,
  emoji,
  alt = '',
  className = 'h-10 w-10 shrink-0 text-xl',
}: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (src && failedUrl !== src) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setFailedUrl(src)}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  const initial = (name ?? '').trim().charAt(0).toUpperCase();

  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full ${className}`}
      {...(alt ? {} : { 'aria-hidden': true })}
    >
      {emoji || initial || '🙂'}
    </span>
  );
}