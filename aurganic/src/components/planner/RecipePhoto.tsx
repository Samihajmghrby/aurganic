"use client";

import { useState } from "react";

/**
 * A small photo of the finished dish. Nothing is drawn when the recipe has no photo link, or when
 * the picture can't be loaded (a broken link must never leave a hole in the card).
 */
export function RecipePhoto({ url, className = "", onFail }: { url?: string; className?: string; onFail?: (url: string) => void }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!url || failed === url) return null;
  return (
    // A plain <img>: the team can host photos anywhere on https, so there is no fixed list of hosts for next/image.
    // The dish name sits right beside it, so the picture itself is decorative.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => (setFailed(url), onFail?.(url))}
      className={`shrink-0 rounded-xl bg-tint object-cover ${className}`}
    />
  );
}
