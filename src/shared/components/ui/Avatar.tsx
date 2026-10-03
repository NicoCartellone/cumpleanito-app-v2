import { useState } from 'react';

interface AvatarProps {
  /** Image URL. May legitimately be null, empty, or point at a dead file. */
  src?: string | null;
  /** Used to derive the initial letter fallback. */
  name?: string | null;
  /** Preferred over the initial. Person rows carry an emoji, groups a folder. */
  emoji?: string | null;
  alt?: string;
  className?: string;
}

/**
 * Image with a graceful fallback chain: url -> emoji -> initial -> 🙂.
 *
 * The failure state tracks the URL that broke, not a boolean. A boolean would
 * latch: if `src` later changes to a fresh, working URL the component would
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
  className = '',
}: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (src && failedUrl !== src) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setFailedUrl(src)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const initial = (name ?? '').trim().charAt(0).toUpperCase();

  return (
    <span
      className={`grid h-full w-full place-items-center ${className}`}
      {...(alt ? {} : { 'aria-hidden': true })}
    >
      {emoji || initial || '🙂'}
    </span>
  );
}