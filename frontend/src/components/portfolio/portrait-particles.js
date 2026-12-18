export const portraitSize = 360;
const formationDuration = 1350;
const neckX = 204;
const neckY = 232;
const rippleDuration = 760;
const toneCount = 16;
const tones = Array.from({ length: toneCount }, (_, index) => {
  const light = index / (toneCount - 1);
  return `rgb(${49 + 206 * light} ${33 + 188 * light} ${48 + 193 * light})`;
});
export const clamp = (value) => Math.max(0, Math.min(1, value));

export function smoothstep(value) {
  const progress = clamp(value);
  return progress * progress * (3 - 2 * progress);
}

export function samplePortraitScatter() {
  return {
    scatterX: (Math.random() - 0.5) * 220,
    scatterY: (Math.random() - 0.6) * 110,
  };
}

export function portraitFormationScatter(elapsed) {
  return (1 - clamp(elapsed / formationDuration)) ** 3;
}

const defaultSpacing = 1.75;

export function samplePortrait(
  image,
  { spacing = defaultSpacing, highlightLift = 2.65, depthMap } = {},
) {
  const sampleSize = Math.ceil(
    portraitSize * Math.max(1, defaultSpacing / spacing),
  );
  const sampleScale = sampleSize / portraitSize;
  const radiusScale = (spacing / defaultSpacing) ** 0.75;
  const source = document.createElement("canvas");
  source.width = sampleSize;
  source.height = sampleSize;
  const context = source.getContext("2d");
  const groups = tones.map(() => []);
  if (!context) return groups;

  context.drawImage(image, 0, 0, sampleSize, sampleSize);
  const { data } = context.getImageData(0, 0, sampleSize, sampleSize);
  let depthPixels;
  if (depthMap) {
    context.drawImage(depthMap, 0, 0, sampleSize, sampleSize);
    depthPixels = context.getImageData(0, 0, sampleSize, sampleSize).data;
  }
  const columns = Math.floor(portraitSize / spacing - 0.5);
  for (let row = 1; row <= columns; row += 1) {
    for (let column = 1; column <= columns; column += 1) {
      const x = (column + Math.random() - 0.5) * spacing;
      const y = (row + Math.random() - 0.5) * spacing;
      const index =
        (Math.floor(y * sampleScale) * sampleSize +
          Math.floor(x * sampleScale)) *
        4;
      const coverage = data[index + 3] / 255;
      if (coverage < 0.2) continue;

      const luminance =
        (data[index] * 0.299 +
          data[index + 1] * 0.587 +
          data[index + 2] * 0.114) /
        255;
      // Retain the cutout's dark details, especially the glasses and hair.
      const light = 1 - (1 - luminance ** 1.35) ** highlightLift;
      const fade = clamp((portraitSize - y) / 64);
      if (Math.random() > (0.19 + light * 0.81) * fade * coverage) continue;

      // Keep one rotation for the whole face, then blend only below the pivot.
      const head = smoothstep((300 - y) / (300 - neckY));
      const tone = Math.round(
        clamp(light + (Math.random() - 0.5) * 0.15) * (toneCount - 1),
      );
      groups[tone].push({
        x,
        y,
        head,
        depth: depthPixels ? (depthPixels[index] / 255 - 0.5) * 110 : 0,
        ...samplePortraitScatter(),
        radius: (0.36 + light * 0.59 + Math.random() * 0.15) * radiusScale,
      });
    }
  }
  return groups;
}

export function paintPortrait(
  context,
  groups,
  wave,
  { angle = 0, view, scatter = 0 } = {},
) {
  const cosineOffset = Math.cos(angle) - 1;
  const sine = Math.sin(angle);
  const highlights = wave ? new Path2D() : null;
  const center = portraitSize / 2;
  const focalLength = 640;
  const yawSin = Math.sin(view?.yaw ?? 0);
  const yawCos = Math.cos(view?.yaw ?? 0);
  const pitchSin = Math.sin(view?.pitch ?? 0);
  const pitchCos = Math.cos(view?.pitch ?? 0);

  context.clearRect(0, 0, portraitSize, portraitSize);
  groups.forEach((points, index) => {
    context.fillStyle = tones[index];
    context.beginPath();
    for (const point of points) {
      const offsetX = point.x - neckX;
      const offsetY = point.y - neckY;
      const shiftX = offsetX * cosineOffset - offsetY * sine;
      const shiftY = offsetX * sine + offsetY * cosineOffset;
      let x = point.x + shiftX * point.head;
      let y = point.y + shiftY * point.head;
      let scale = 1;
      if (view) {
        const localX = x - center;
        const localY = y - center;
        const turnedX = localX * yawCos + point.depth * yawSin;
        const turnedDepth = point.depth * yawCos - localX * yawSin;
        const tiltedY = localY * pitchCos - turnedDepth * pitchSin;
        const tiltedDepth = localY * pitchSin + turnedDepth * pitchCos;
        // Normalize against the source view to preserve the portrait at rest.
        scale = (focalLength - point.depth) / (focalLength - tiltedDepth);
        x = center + turnedX * scale;
        y = center + tiltedY * scale;
      }
      x += point.scatterX * scatter;
      y += point.scatterY * scatter;
      let glow = 0;
      if (wave) {
        const dx = x - wave.x;
        const dy = y - wave.y;
        const distance = Math.hypot(dx, dy);
        const envelope = clamp(1 - Math.abs(distance - wave.radius) / 32);
        glow = envelope ** 2 * wave.strength;
        const displacement = (11 * glow) / Math.max(distance, 12);
        x += dx * displacement;
        y += dy * displacement;
      }
      const radius = point.radius * scale * (1 + glow * 0.65);
      const path = glow > 0.18 ? highlights : context;
      path.moveTo(x + radius, y);
      path.arc(x, y, radius, 0, Math.PI * 2);
    }
    context.fill();
  });
  if (highlights) {
    context.fillStyle = "#ffe3f4";
    context.fill(highlights);
  }
}

export function portraitWave(ripple, now) {
  const progress = clamp((now - ripple.start) / rippleDuration);
  if (progress === 1) return undefined;

  return {
    x: ripple.x,
    y: ripple.y,
    radius: progress * portraitSize,
    strength: (1 - progress) ** 1.35,
  };
}
