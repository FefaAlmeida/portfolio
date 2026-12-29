"use client";

import { useEffect, useRef } from "react";
import {
  particleFrameInterval,
  portraitFormationScatter,
  samplePortraitScatter,
} from "@/components/portfolio/portrait-particles";
import { drawHeroRoom } from "./room";

const width = 360;
const height = 360;
const pivotY = height * 0.55;
const focalLength = 700;
const spacing = 1.45;
const bustBottom = 295;
const rippleDuration = 760;
const toneCount = 24;
const tones = Array.from({ length: toneCount }, (_, index) => {
  const light = index / (toneCount - 1);
  return `rgb(${61 + 181 * light} ${33 + 149 * light} ${54 + 159 * light})`;
});

function portraitLuminance(data, index) {
  return (
    (data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114) /
    255
  );
}

function samplePortrait(image, depthMap) {
  const sampleScale = 1.5;
  const source = document.createElement("canvas");
  source.width = width * sampleScale;
  source.height = height * sampleScale;
  const context = source.getContext("2d");
  if (!context) return [];
  context.scale(sampleScale, sampleScale);

  // Trace the bust in the photo before sampling its luminance.
  const cropWidth = (160 / 300) * image.width;
  const cropHeight = (193 / 400) * image.height;
  const sampleHeight = 420;
  const portraitZoom = 1.11;
  // The mask uses the sample canvas coordinates. Undo that stretch before projection.
  const portraitScaleY =
    (portraitZoom * width * cropHeight) / (sampleHeight * cropWidth);
  context.save();
  const silhouette = new Path2D(
    "M 21 370 Q 40 332 48 299 Q 53 258 69 226 Q 81 210 89 197 Q 90 179 104 151 Q 98 134 103 113 Q 104 89 114 73 Q 125 53 140 44 Q 152 35 170 36 Q 198 37 214 56 Q 229 73 238 98 Q 242 114 240 149 Q 241 175 258 184 Q 265 188 283 191 Q 304 197 314 212 Q 320 226 323 250 Q 328 279 339 317 L 354 370 Z",
  );
  context.clip(silhouette);
  context.drawImage(
    image,
    (100 / 300) * image.width,
    (120 / 400) * image.height,
    cropWidth,
    cropHeight,
    0,
    0,
    width,
    sampleHeight,
  );
  const { data } = context.getImageData(0, 0, source.width, source.height);
  context.restore();
  let depthPixels;
  if (depthMap) {
    const depthHeight = (depthMap.height * width) / depthMap.width;
    context.drawImage(depthMap, 0, 0, width, depthHeight);
    depthPixels = context.getImageData(0, 0, source.width, source.height).data;
  }
  const groups = tones.map(() => []);
  const detailOffset = 4;
  const horizontalSampleOffset = detailOffset * sampleScale * 4;
  const verticalSampleOffset = horizontalSampleOffset * source.width;
  for (
    let row = Math.ceil(detailOffset / spacing);
    row * spacing < bustBottom;
    row++
  ) {
    const rowOffset = (row % 2) * spacing * 0.5;
    for (
      let column = detailOffset + 1 + rowOffset;
      column < width - detailOffset - 1;
      column += spacing
    ) {
      const x = column + (Math.random() - 0.5) * spacing;
      const y = row * spacing + (Math.random() - 0.5) * spacing;
      const index =
        (Math.floor(y * sampleScale) * source.width +
          Math.floor(x * sampleScale)) *
        4;
      const coverage = data[index + 3] / 255;
      if (!coverage) continue;

      const light = portraitLuminance(data, index);
      const left = index - horizontalSampleOffset;
      const right = index + horizontalSampleOffset;
      const top = index - verticalSampleOffset;
      const bottom = index + verticalSampleOffset;
      // Keep fine features from the photo without sharpening the silhouette mask.
      let detail = 0;
      if (
        data[left + 3] === 255 &&
        data[right + 3] === 255 &&
        data[top + 3] === 255 &&
        data[bottom + 3] === 255
      ) {
        const surroundingLight =
          (portraitLuminance(data, left) +
            portraitLuminance(data, right) +
            portraitLuminance(data, top) +
            portraitLuminance(data, bottom)) /
          4;
        detail = light - surroundingLight;
      }
      const fade = Math.min(1, (bustBottom - y) / 26);
      const exposure = Math.max(0, Math.min(1, light + detail * 0.65));
      const brightness = 1 - (1 - exposure) ** 2.7;
      const density = (0.45 + 0.55 * brightness) * fade * coverage;
      if (Math.random() > density) continue;
      let relighting = 0;
      if (depthPixels) {
        const across = depthPixels[right] - depthPixels[left];
        const down = depthPixels[bottom] - depthPixels[top];
        relighting = Math.max(
          -0.08,
          Math.min(0.1, across * 0.006 + down * 0.003),
        );
      }
      const tone = Math.min(
        1,
        Math.max(
          0,
          brightness * 1.04 + 0.03 + (Math.random() - 0.5) * 0.07 + relighting,
        ),
      );
      const band = Math.round(tone * (toneCount - 1));

      // Unproject each photo sample using its estimated depth.
      const relief = depthPixels ? (depthPixels[index] / 255 - 0.5) * 110 : 0;
      const z = relief + (Math.random() - 0.5) * 4;
      const scale = 1 - z / focalLength;
      groups[band].push({
        x: (x - width / 2) * portraitZoom * scale,
        y: ((y - pivotY) * portraitScaleY + 28) * scale,
        z,
        radius: (0.25 + brightness * 0.42) * scale,
        ...samplePortraitScatter(),
      });
    }
  }
  return groups;
}

export default function HeroAvatar({ locale, name, portraitUrl, portraitAlt }) {
  const canvasRef = useRef(null);
  const controlRef = useRef(null);
  const english = locale === "en-US";

  useEffect(() => {
    const canvas = canvasRef.current;
    const control = controlRef.current;
    const context = canvas.getContext("2d");
    if (!context) return;
    const scene = canvas.closest(".portfolio-hero");
    const room = scene?.querySelector(".hero-room");
    const roomContext = room?.getContext("2d");
    const stage = canvas.closest(".hero-stage");
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const image = new Image();
    const depthMap = new Image();
    let points = [];
    let ripples = [];
    let frame = 0;
    let startedAt;
    let comingTogether = !preference.matches;
    let visible = false;
    const target = { yaw: 0, pitch: 0 };
    let yaw = 0;
    let pitch = 0;
    let lastFrame;
    let roomWidth = 0;
    let roomHeight = 0;
    let stageHeight = 0;
    let stageTop = 0;

    function paintRoom() {
      drawHeroRoom(
        roomContext,
        roomWidth,
        roomHeight,
        stageTop,
        stageHeight,
        yaw,
        pitch,
      );
    }

    function queueDraw() {
      if (!frame && visible && points.length)
        frame = requestAnimationFrame(draw);
    }

    function draw(time) {
      frame = 0;
      startedAt ??= time;
      const elapsed = lastFrame === undefined ? 16 : time - lastFrame;
      if (lastFrame !== undefined && elapsed < particleFrameInterval) {
        queueDraw();
        return;
      }
      lastFrame = time;
      const moving = !preference.matches;
      const scatter =
        moving && comingTogether
          ? portraitFormationScatter(time - startedAt)
          : 0;
      comingTogether = scatter > 0;
      const blend = moving ? 1 - Math.exp(-elapsed / 105) : 1;
      const nextYaw = moving ? target.yaw : 0;
      const nextPitch = moving ? target.pitch : 0;
      const previousYaw = yaw;
      const previousPitch = pitch;
      yaw += (nextYaw - yaw) * blend;
      pitch += (nextPitch - pitch) * blend;
      if (Math.abs(nextYaw - yaw) < 0.001) yaw = nextYaw;
      if (Math.abs(nextPitch - pitch) < 0.001) pitch = nextPitch;
      if (yaw !== previousYaw)
        scene?.style.setProperty("--hero-parallax-x", `${yaw * 35}px`);
      if (pitch !== previousPitch)
        scene?.style.setProperty("--hero-parallax-y", `${pitch * 32}px`);
      const portraitYaw = yaw * 0.55;
      const portraitPitch = pitch * 0.5;
      const sinYaw = Math.sin(portraitYaw);
      const cosYaw = Math.cos(portraitYaw);
      const sinPitch = Math.sin(portraitPitch);
      const cosPitch = Math.cos(portraitPitch);
      ripples = ripples.filter(
        ({ started }) => time - started < rippleDuration,
      );
      const waves = ripples.map(({ x, y, started }) => {
        const progress = Math.max(0, (time - started) / rippleDuration);
        const radius = progress * 155;
        return {
          x,
          y,
          radius,
          inner: Math.max(0, radius - 32) ** 2,
          outer: (radius + 32) ** 2,
          strength: (1 - progress) ** 1.35,
        };
      });

      if (roomContext && (yaw !== previousYaw || pitch !== previousPitch)) {
        paintRoom();
      }
      context.clearRect(0, 0, width, height);
      const highlights = waves.length ? new Path2D() : null;
      points.forEach((group, index) => {
        context.fillStyle = tones[index];
        context.beginPath();
        for (const point of group) {
          const x = point.x * cosYaw + point.z * sinYaw;
          const depth = point.z * cosYaw - point.x * sinYaw;
          const y = point.y * cosPitch - depth * sinPitch;
          const perspective =
            focalLength / (focalLength - depth * cosPitch - point.y * sinPitch);
          const baseX = width / 2 + x * perspective + point.scatterX * scatter;
          const baseY = pivotY + y * perspective + point.scatterY * scatter;
          let px = baseX;
          let py = baseY;
          let glow = 0;

          for (const wave of waves) {
            const dx = baseX - wave.x;
            const dy = baseY - wave.y;
            const distanceSquared = dx * dx + dy * dy;
            if (distanceSquared < wave.inner || distanceSquared > wave.outer)
              continue;
            const distance = Math.sqrt(distanceSquared);
            const envelope = 1 - Math.abs(distance - wave.radius) / 32;
            const energy = envelope ** 2 * wave.strength;
            const displacement =
              (22 * energy * perspective) / Math.max(distance, 12);
            px += dx * displacement;
            py += dy * displacement;
            glow = Math.max(glow, energy);
          }

          const radius = point.radius * perspective * (1 + glow * 0.75);
          const path = glow > 0.16 ? highlights : context;
          path.moveTo(px + radius, py);
          path.arc(px, py, radius, 0, Math.PI * 2);
        }
        context.fill();
      });
      if (highlights) {
        context.fillStyle = "#ffc4e2";
        context.fill(highlights);
      }
      if (
        comingTogether ||
        waves.length ||
        yaw !== nextYaw ||
        pitch !== nextPitch
      )
        queueDraw();
      else lastFrame = undefined;
    }

    function resize() {
      const { clientWidth, clientHeight } = canvas;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(clientWidth * scale));
      canvas.height = Math.max(1, Math.round(clientHeight * scale));
      context.setTransform(
        canvas.width / width,
        0,
        0,
        canvas.height / height,
        0,
        0,
      );
      if (room && roomContext && stage) {
        roomWidth = room.clientWidth;
        roomHeight = room.clientHeight;
        stageHeight = stage.clientHeight;
        stageTop =
          stage.getBoundingClientRect().top - room.getBoundingClientRect().top;
        room.width = Math.max(1, Math.round(roomWidth * scale));
        room.height = Math.max(1, Math.round(roomHeight * scale));
        roomContext.setTransform(scale, 0, 0, scale, 0, 0);
        paintRoom();
      }
      queueDraw();
    }

    function position(event) {
      const bounds = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - bounds.left) / bounds.width) * width,
        y: ((event.clientY - bounds.top) / bounds.height) * height,
      };
    }

    function move(event) {
      if (event.pointerType === "touch" || preference.matches) return;
      const { x, y } = position(event);
      const horizontal = x / width - 0.5;
      const vertical = 0.5 - y / height;
      target.yaw = Math.abs(horizontal) > 0.004 ? horizontal * 0.52 : 0;
      target.pitch = Math.abs(vertical) > 0.004 ? vertical * 0.24 : 0;
      queueDraw();
    }

    function leave() {
      target.yaw = 0;
      target.pitch = 0;
      queueDraw();
    }

    function activate(event) {
      if (preference.matches || !points.length) return;
      const origin = event.detail
        ? position(event)
        : { x: width / 2, y: height * 0.43 };
      ripples = [
        ...ripples.slice(-2),
        { ...origin, started: performance.now() },
      ];
      queueDraw();
    }

    function changeMotionPreference() {
      ripples = [];
      control.disabled = preference.matches || !points.length;
      leave();
    }

    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    if (room) sizes.observe(room);
    if (portraitUrl) return () => sizes.disconnect();
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) queueDraw();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        lastFrame = undefined;
      }
    });
    visibility.observe(canvas);
    control.addEventListener("click", activate);
    control.addEventListener("pointermove", move);
    control.addEventListener("pointerleave", leave);
    control.addEventListener("pointercancel", leave);
    preference.addEventListener("change", changeMotionPreference);
    changeMotionPreference();
    let active = true;
    // Depth Anything V2 Small output, cropped to the same region as the photo.
    depthMap.src = "/fernanda-portrait-depth.webp";
    image.src = "/foto_sobre_secundaria.jpeg";
    Promise.all([image.decode(), depthMap.decode().catch(() => null)])
      .then(() => {
        if (!active) return;
        points = samplePortrait(image, depthMap.naturalWidth ? depthMap : null);
        control.disabled = preference.matches || !points.length;
        queueDraw();
      })
      .catch(() => {});

    return () => {
      active = false;
      sizes.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      control.removeEventListener("click", activate);
      control.removeEventListener("pointermove", move);
      control.removeEventListener("pointerleave", leave);
      control.removeEventListener("pointercancel", leave);
      preference.removeEventListener("change", changeMotionPreference);
      scene?.style.removeProperty("--hero-parallax-x");
      scene?.style.removeProperty("--hero-parallax-y");
    };
  }, [portraitUrl]);

  return (
    <div className="hero-portrait-frame">
      {portraitUrl && (
        // biome-ignore lint/performance/noImgElement: Authenticated previews need the session on the media request.
        <img
          src={portraitUrl}
          alt={portraitAlt || name}
          className="absolute inset-0 size-full object-contain"
        />
      )}
      <canvas
        ref={canvasRef}
        className="hero-portrait"
        role={portraitUrl ? undefined : "img"}
        aria-hidden={portraitUrl ? true : undefined}
        aria-label={
          english
            ? "Particle portrait of Fernanda Gabriela"
            : "Retrato de Fernanda Gabriela em partículas"
        }
      />
      <button
        ref={controlRef}
        type="button"
        className="hero-portrait-control"
        aria-label={
          english
            ? "Animate the particle portrait"
            : "Animar retrato em partículas"
        }
        disabled
      />
    </div>
  );
}
