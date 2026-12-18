"use client";

import { useEffect, useRef } from "react";
import { drawHeroRoom } from "@/components/hero/room";

export default function RoomBackground() {
  const roomRef = useRef(null);

  useEffect(() => {
    const canvas = roomRef.current;
    const context = canvas.getContext("2d");
    if (!context) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      // Keep the backing canvas within browser limits on tall sections.
      const scale = Math.min(
        window.devicePixelRatio,
        2,
        4096 / Math.max(width, height),
      );
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      drawHeroRoom(context, width, height, 0, height, 0, 0, {
        platform: false,
      });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="room-background pointer-events-none absolute inset-0 z-0"
      aria-hidden="true"
    >
      <canvas ref={roomRef} className="absolute inset-0 size-full" />
    </div>
  );
}
