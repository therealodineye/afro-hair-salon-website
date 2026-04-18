"use client";

import { useRef } from "react";

export default function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  function handleCanPlay() {
    if (ref.current) ref.current.playbackRate = 0.75;
  }

  function handleEnded() {
    const v = ref.current;
    if (!v) return;
    v.pause();
    // Seek to the very last frame
    v.currentTime = v.duration;
  }

  return (
    <video
      ref={ref}
      className="absolute inset-0 w-full h-full object-cover object-center opacity-95"
      autoPlay
      muted
      playsInline
      preload="auto"
      poster="/page_bg.jpeg"
      aria-hidden="true"
      onCanPlay={handleCanPlay}
      onEnded={handleEnded}
    >
      <source src="/video/new_video.mp4" type="video/mp4" />
    </video>
  );
}
