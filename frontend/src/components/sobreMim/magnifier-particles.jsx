// @refresh reset
import { useEffect, useRef } from "react";
import { particleFrameInterval } from "@/components/portfolio/portrait-particles";
import { storyImages } from "./story-images";

const width = 648;
const height = 432;
const spacing = 3.5;
const tones = 16;
const focalLength = 1150;
const rippleDuration = 760;
const [magnifierSource] = storyImages;

function sampleMagnifier(image, emphasizeRim, contain) {
  const sampler = document.createElement("canvas");
  sampler.width = width;
  sampler.height = height;
  const context = sampler.getContext("2d", { willReadFrequently: true });
  const scale = Math.min(width / image.width, height / image.height);
  const imageWidth = contain ? image.width * scale : width;
  const imageHeight = contain ? image.height * scale : height;
  context.drawImage(
    image,
    (width - imageWidth) / 2,
    (height - imageHeight) / 2,
    imageWidth,
    imageHeight,
  );
  const { data } = context.getImageData(0, 0, width, height);
  const dots = Array.from({ length: tones }, () => []);

  // Sample the cutout's luminance and alpha to vary dot size and density.
  for (let row = spacing; row < height; row += spacing) {
    for (let column = spacing; column < width; column += spacing) {
      const x = column + (Math.random() - 0.5) * spacing;
      const y = row + (Math.random() - 0.5) * spacing;
      const index = (Math.floor(y) * width + Math.floor(x)) * 4;
      const coverage = data[index + 3] / 255;
      if (!coverage) continue;

      const luminance =
        (data[index] * 0.299 +
          data[index + 1] * 0.587 +
          data[index + 2] * 0.114) /
        255;
      // The transparent cutout's metal rim surrounds (140, 137) in sample coordinates.
      const rim =
        emphasizeRim &&
        Math.abs(Math.hypot((x - 140) / 130, (y - 137) / 132) - 0.98) < 0.055;
      const tone = emphasizeRim && !rim ? luminance ** 1.46 : luminance;
      const brightness = 1 - (1 - tone) ** 2.65;
      const density = rim ? 0.7 + 0.3 * brightness : 0.22 + 0.78 * brightness;
      if (Math.random() > density * coverage) continue;

      const shade = Math.round(
        (rim ? 0.34 + 0.66 * brightness : brightness) * (tones - 1),
      );
      const radius = (rim ? 0.83 : 0.6) + brightness * 1.02;
      const revealOrder = Math.random();
      dots[shade].push({
        x: x - width / 2,
        y: y - height / 2,
        depth: (luminance - 0.5) * 58,
        radius,
        revealAt:
          revealOrder < 0.015 ? -0.08 : 0.4 * (x / width) + 0.45 * revealOrder,
      });
    }
  }

  return dots;
}

function drawMagnifier(context, dots, yaw, pitch, waves, formationProgress) {
  const sinYaw = Math.sin(yaw);
  const cosYaw = Math.cos(yaw);
  const sinPitch = Math.sin(pitch);
  const cosPitch = Math.cos(pitch);
  const fit = 1 - (Math.abs(yaw) + Math.abs(pitch)) * 0.21;
  const highlights = new Path2D();

  context.clearRect(0, 0, width, height);
  dots.forEach((group, index) => {
    const light = index / (tones - 1);
    context.fillStyle = `rgb(${49 + 206 * light} ${33 + 188 * light} ${48 + 193 * light})`;
    context.beginPath();
    for (const point of group) {
      const growth = Math.min(1, (formationProgress - point.revealAt) / 0.15);
      if (growth <= 0) continue;

      // Offset the viewing angle from the resting projection of the cutout.
      const depth = point.depth * cosYaw - point.x * sinYaw;
      const turnedDepth = depth * cosPitch + point.y * sinPitch;
      const perspective =
        (fit * (focalLength - point.depth)) / (focalLength - turnedDepth);
      const baseX =
        width / 2 + (point.x * cosYaw + point.depth * sinYaw) * perspective;
      const baseY =
        height / 2 + (point.y * cosPitch - depth * sinPitch) * perspective;
      let x = baseX;
      let y = baseY;
      let glow = 0;
      for (const wave of waves) {
        const dx = baseX - wave.x;
        const dy = baseY - wave.y;
        const distance = Math.hypot(dx, dy);
        const envelope = Math.max(0, 1 - Math.abs(distance - wave.radius) / 48);
        const energy = envelope ** 2 * wave.strength;
        const displacement = (34 * energy) / Math.max(distance, 16);
        x += dx * displacement;
        y += dy * displacement;
        glow = Math.max(glow, energy);
      }
      const radius = point.radius * growth * perspective * (1 + glow * 0.75);
      const path = glow > 0.16 ? highlights : context;
      path.moveTo(x + radius, y);
      path.arc(x, y, radius, 0, Math.PI * 2);
    }
    context.fill();
  });
  context.fillStyle = "#ffe3f4";
  context.fill(highlights);
}

export default function MagnifierParticles({
  className,
  imageSrc,
  customImage,
  label,
  formationActive,
  prepareImage,
  formationDuration,
}) {
  const canvasRef = useRef(null);
  const buttonRef = useRef(null);
  const imageRef = useRef(null);
  const sampledImage = useRef(null);

  useEffect(() => {
    if (!prepareImage || imageRef.current?.getAttribute("src") === imageSrc)
      return;
    const image = new Image();
    image.src = imageSrc;
    imageRef.current = image;
  }, [imageSrc, prepareImage]);

  useEffect(() => {
    if (!formationActive) return;
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    const image = imageRef.current;
    delete canvas.dataset.formationStarted;
    const context = canvas.getContext("2d");
    if (!context) {
      canvas.dataset.formationStarted = "";
      return;
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let forming = !motion.matches;
    let formationStartedAt;
    if (forming) context.clearRect(0, 0, width, height);
    let dots;
    let frame = 0;
    let inView = false;
    let lastFrame;
    let yaw = 0;
    let pitch = 0;
    let targetYaw = 0;
    let targetPitch = 0;
    let ripples = [];

    function schedule() {
      if (!frame && dots && inView) frame = requestAnimationFrame(draw);
    }

    function draw(time) {
      frame = 0;
      if (
        document.documentElement.hasAttribute("data-portfolio-scrolling") ||
        (lastFrame !== undefined && time - lastFrame < particleFrameInterval)
      ) {
        schedule();
        return;
      }
      if (formationStartedAt === undefined) {
        formationStartedAt = time;
        canvas.dataset.formationStarted = "";
      }
      const formationProgress = forming
        ? Math.min(1, (time - formationStartedAt) / formationDuration)
        : 1;
      forming = formationProgress < 1;
      const elapsed = time - (lastFrame ?? time - 16);
      const blend = motion.matches ? 1 : 1 - Math.exp(-elapsed / 105);
      yaw += (targetYaw - yaw) * blend;
      pitch += (targetPitch - pitch) * blend;
      if (Math.abs(targetYaw - yaw) < 0.001) yaw = targetYaw;
      if (Math.abs(targetPitch - pitch) < 0.001) pitch = targetPitch;

      ripples = ripples.filter(
        ({ started }) => time - started < rippleDuration,
      );
      const waves = ripples.map(({ x, y, started }) => {
        const progress = Math.max(0, (time - started) / rippleDuration);
        return {
          x,
          y,
          radius: progress * 246,
          strength: (1 - progress) ** 1.35,
        };
      });

      drawMagnifier(context, dots, yaw, pitch, waves, formationProgress);
      canvas.dataset.ready = "";
      lastFrame = undefined;
      if (
        forming ||
        ripples.length ||
        yaw !== targetYaw ||
        pitch !== targetPitch
      ) {
        lastFrame = time;
        schedule();
      }
    }

    function move(event) {
      if (event.pointerType === "touch" || motion.matches) return;
      const bounds = canvas.getBoundingClientRect();
      targetYaw = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.29;
      targetPitch = (0.5 - (event.clientY - bounds.top) / bounds.height) * 0.12;
      schedule();
    }

    function reset() {
      targetYaw = 0;
      targetPitch = 0;
      schedule();
    }

    function activate(event) {
      if (motion.matches || !dots) return;
      const bounds = canvas.getBoundingClientRect();
      const origin = event.detail
        ? {
            x: ((event.clientX - bounds.left) / bounds.width) * width,
            y: ((event.clientY - bounds.top) / bounds.height) * height,
          }
        : { x: width * 0.22, y: height * 0.32 };
      ripples = [
        ...ripples.slice(-2),
        { ...origin, started: performance.now() },
      ];
      schedule();
    }

    function changeMotionPreference() {
      ripples = [];
      if (motion.matches) forming = false;
      button.disabled = motion.matches || !dots;
      reset();
    }

    function loadImage() {
      dots = sampleMagnifier(image, imageSrc === magnifierSource, customImage);
      sampledImage.current = { image, customImage, dots };
      changeMotionPreference();
    }

    function failImage() {
      canvas.dataset.formationStarted = "";
      button.disabled = true;
    }
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        lastFrame = undefined;
      }
    });
    visibility.observe(canvas.closest("article") ?? canvas);
    if (
      sampledImage.current?.image === image &&
      sampledImage.current.customImage === customImage
    ) {
      dots = sampledImage.current.dots;
      changeMotionPreference();
    } else if (image.complete) {
      if (image.naturalWidth > 0) loadImage();
      else failImage();
    } else {
      image.addEventListener("load", loadImage);
      image.addEventListener("error", failImage);
    }
    button.addEventListener("click", activate);
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerleave", reset);
    button.addEventListener("pointercancel", reset);
    motion.addEventListener("change", changeMotionPreference);
    return () => {
      image.removeEventListener("load", loadImage);
      image.removeEventListener("error", failImage);
      cancelAnimationFrame(frame);
      visibility.disconnect();
      delete canvas.dataset.ready;
      button.removeEventListener("click", activate);
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerleave", reset);
      button.removeEventListener("pointercancel", reset);
      motion.removeEventListener("change", changeMotionPreference);
    };
  }, [formationActive, formationDuration, imageSrc, customImage]);

  return (
    <button
      ref={buttonRef}
      type="button"
      className={className}
      aria-label={label}
      disabled
    >
      <canvas ref={canvasRef} width={width} height={height} inert />
    </button>
  );
}
