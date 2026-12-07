"use client";

import { useEffect, useRef, useState } from "react";
import "mapillary-js/dist/mapillary.css";

type Props = {
  imageId: string;
  token: string;
};

/** 360° street imagery from Mapillary. Players can look around and walk along the street. */
export function StreetViewer({ imageId, token }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let viewer: import("mapillary-js").Viewer | undefined;
    let observer: ResizeObserver | undefined;
    let cancelled = false;

    import("mapillary-js").then(({ Viewer }) => {
      if (cancelled) return;
      viewer = new Viewer({
        accessToken: token,
        container,
        component: { cover: false },
        // Tile requests fail with "Param z must be a number", so load whole
        // images instead of high-resolution tiles
        imageTiling: false,
      });
      viewer.moveTo(imageId).catch(() => {
        if (!cancelled) setFailed(true);
      });

      observer = new ResizeObserver(() => viewer?.resize());
      observer.observe(container);
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      viewer?.remove();
    };
  }, [imageId, token]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-surface">
      {/* MapillaryJS makes its container position: relative, so size it with h-full */}
      <div ref={containerRef} className="h-full w-full" />
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted">
          This image couldn&apos;t be loaded. You can still make a guess.
        </div>
      )}
    </div>
  );
}
