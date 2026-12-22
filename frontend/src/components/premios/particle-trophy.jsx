import ParticleScene from "@/components/portfolio/particle-scene";
import {
  addParticle,
  clamp,
  createParticleGroups,
  portraitSize,
  samplePortraitScatter,
  smoothstep,
} from "@/components/portfolio/portrait-particles";

const height = 280;
const crop = { left: 12, right: 342, top: 17, bottom: 285 };
const spacing = 1.08;
const footCenter = 179;
const footRadius = 28;
// Vertical profiles of the rim, bowl, stem and foot in the source drawing.
const cupProfile = [
  [29, 178, 30, 22],
  [83, 178, 31, 24],
  [96, 178, 27, 21],
  [107, 179, 16, 14],
  [116, 180, 9, 8],
  [127, 179, 9, 8],
  [134, 176, 16, 11],
  [144, 176, 25, 15],
  [160, 179, 28, 15],
];

// Three strokes and one dot radiate out from each side of the top book.
const sparkSeeds = [
  [112, 117],
  [83, 105],
  [57, 147],
  [59, 123],
  [230, 132],
  [264, 120],
  [307, 125],
  [275, 83],
];

function curvedDepth(distance) {
  return Math.sqrt(Math.max(0, 1 - distance ** 2));
}

function footEdge(x) {
  return 153 + 6 * curvedDepth((x - footCenter) / footRadius);
}

function coverDepth(x, y) {
  return 12 + (y - 159) * 1.7 + (x - footCenter) * 0.13;
}

function coverEdge(x) {
  return 156 + 12 * smoothstep((x - 92) / 90) - 8 * clamp((x - 182) / 77);
}

function trophyRelief(x, y) {
  const lower = cupProfile.findIndex(([position]) => y <= position);
  const index = lower < 0 ? cupProfile.length - 1 : Math.max(lower, 1);
  const [top, center, radius, relief] = cupProfile[index - 1];
  const [bottom, nextCenter, nextRadius, nextRelief] = cupProfile[index];
  const blend = smoothstep((y - top) / (bottom - top));
  const offset = Math.abs(x - (center + (nextCenter - center) * blend));
  const width = radius + (nextRadius - radius) * blend;
  const curve = 1 - smoothstep(offset / width);
  const handle = smoothstep((offset - width) / 24);
  return 3 + curve * (relief + (nextRelief - relief) * blend) - handle * 6;
}

function sceneDepth(x, y, light, spark, trophy) {
  if (spark) return -34 + light * 8;
  const front = coverDepth(x, coverEdge(x));
  const cover = Math.min(front, coverDepth(x, y));
  if (trophy) {
    // Finish blending before the outline meets the book so both edges tilt together.
    const contact = smoothstep((y - 135) / 15);
    return trophyRelief(x, y) * (1 - contact) + cover * contact;
  }

  return (
    cover + 9 * smoothstep((y - 193) / 15) - 6 * smoothstep((y - 232) / 18)
  );
}

function contactLight(x, y, trophy) {
  const distance = x - footCenter;
  const fromEdge = y - footEdge(x);
  if (trophy) {
    const rim = Math.exp(-(((fromEdge + 4.5) / 2.1) ** 2));
    const underside = smoothstep((fromEdge + 3) / 5);
    return 0.16 * rim - 0.09 * underside;
  }

  if (y < 148 || y > 175) return 0;
  const shadow = Math.exp(
    -(((distance - 1) / 27) ** 4) - ((fromEdge - 1) / 4) ** 2,
  );
  return -0.17 * shadow;
}

function paintCoverage(data, index) {
  const red = data[index];
  const green = data[index + 1];
  const blue = data[index + 2];
  // The white paper and its blue-gray dots are outside the painted shapes.
  const chroma = Math.max(red, green, blue) - Math.min(red, green, blue);
  return blue > Math.max(red, green) ? 0 : clamp((chroma - 18) / 38);
}

function hasPaintedNeighbors(data, index, rowSize, minimum) {
  const neighbors =
    Number(paintCoverage(data, index - rowSize) >= 0.25) +
    Number(paintCoverage(data, index + rowSize) >= 0.25) +
    Number(paintCoverage(data, index - 4) >= 0.25) +
    Number(paintCoverage(data, index + 4) >= 0.25);
  return neighbors >= minimum;
}

function isTrophyPoint(context, outline, x, y) {
  return (
    y < 161 &&
    (context.isPointInPath(outline, x, y, "evenodd") ||
      context.isPointInStroke(outline, x, y))
  );
}

function markSparks(context, data, width, sourceHeight, trophy, books) {
  const marks = new Uint8Array(width * sourceHeight);
  for (let y = crop.top; y < crop.bottom; y++) {
    for (let x = crop.left; x < crop.right; x++) {
      const pixel = y * width + x;
      if (paintCoverage(data, pixel * 4) < 0.1) continue;
      if (context.isPointInPath(books, x + 0.5, y + 0.5)) continue;
      if (isTrophyPoint(context, trophy, x + 0.5, y + 0.5)) continue;
      // Keep the painted contour with the books and exclude it from the sparks.
      marks[pixel] = context.isPointInStroke(books, x + 0.5, y + 0.5) ? 3 : 1;
    }
  }

  // Keep whole painted shapes around the selected positions.
  const neighbors = [
    -width - 1,
    -width,
    -width + 1,
    -1,
    1,
    width - 1,
    width,
    width + 1,
  ];
  for (const [x, y] of sparkSeeds) {
    const pixel = y * width + x;
    if (marks[pixel] !== 1) continue;
    const component = [pixel];
    marks[pixel] = 2;
    for (let index = 0; index < component.length; index++) {
      for (const offset of neighbors) {
        const neighbor = component[index] + offset;
        if (marks[neighbor] !== 1) continue;
        marks[neighbor] = 2;
        component.push(neighbor);
      }
    }
  }
  return marks;
}

async function loadTrophyPoints() {
  const image = new window.Image();
  image.src = "/awards/trophy-without-bouquet.webp";
  await image.decode();

  const source = document.createElement("canvas");
  source.width = image.naturalWidth;
  source.height = image.naturalHeight;
  const context = source.getContext("2d");
  const groups = createParticleGroups();
  if (!context) return { groups, hasDepth: false };

  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, source.width, source.height);
  const trophyOutline = new Path2D(
    "M 148 32 Q 177 28 206 31 L 210 44 L 237 44 Q 240 77 207 94 Q 203 104 191 110 Q 184 121 193 134 Q 199 142 205 147 Q 210 156 196 157 Q 177 161 157 157 Q 147 156 152 146 Q 158 138 165 132 Q 175 118 165 110 Q 153 103 147 94 Q 120 82 121 43 L 148 42 Z M 126 49 Q 127 73 148 87 L 147 49 Z M 210 50 L 209 86 Q 229 75 232 51 Z",
  );
  const bookOutline = new Path2D(
    "M 101 157 Q 122 150 157 151 Q 216 147 259 154 Q 255 163 255 171 Q 280 177 282 191 Q 285 205 279 214 L 277 221 Q 272 237 280 248 Q 279 251 267 253 L 201 271 Q 152 265 103 254 Q 94 251 95 238 Q 95 224 107 221 Q 111 218 105 215 Q 116 209 115 202 Q 113 195 103 187 Q 96 185 92 181 Q 86 168 95 160 Z",
  );
  context.lineWidth = 6;
  const sparks = markSparks(
    context,
    data,
    source.width,
    source.height,
    trophyOutline,
    bookOutline,
  );
  const offsetX = (portraitSize - crop.left - crop.right) / 2;
  const offsetY = (height - crop.top - crop.bottom) / 2;

  for (let row = crop.top; row < crop.bottom; row += spacing) {
    for (let column = crop.left; column < crop.right; column += spacing) {
      const x = column + Math.random() * spacing;
      const y = row + Math.random() * spacing;
      const pixel = Math.floor(y) * source.width + Math.floor(x);
      if (sparks[pixel] === 1) continue;
      const spark = sparks[pixel] === 2;
      const index = 4 * pixel;
      const coverage = paintCoverage(data, index);
      if (coverage < 0.1) continue;
      // Preserve the deliberate sparks while removing isolated pigment along the subject.
      if (
        !spark &&
        !hasPaintedNeighbors(
          data,
          index,
          source.width * 4,
          sparks[pixel] === 3 ? 3 : 2,
        )
      )
        continue;

      const red = data[index];
      const green = data[index + 1];
      const blue = data[index + 2];

      const trophy =
        !spark &&
        isTrophyPoint(
          context,
          trophyOutline,
          Math.floor(x) + 0.5,
          Math.floor(y) + 0.5,
        );
      const bookEdge =
        !spark && !trophy && context.isPointInStroke(bookOutline, x, y);
      const contact = spark ? 0 : contactLight(x, y, trophy);
      const luminance = (red * 0.299 + green * 0.587 + blue * 0.114) / 255;
      const contrast = clamp((luminance - 0.26) / 0.68);
      const light = Math.max(
        bookEdge ? 0.26 : 0.09,
        clamp(0.12 + contrast * 0.78 + contact + (Math.random() - 0.5) * 0.23),
      );
      const density =
        coverage *
        (bookEdge ? 0.86 : (0.58 + light * 0.4) * (spark ? 0.58 : 1));
      if (Math.random() > density) continue;

      addParticle(
        groups,
        {
          x: x + offsetX,
          y: y + offsetY,
          depth: sceneDepth(x, y, light, spark, trophy),
          radius: bookEdge
            ? 0.27 + light * 0.23
            : 0.25 + light * 0.46 + Math.random() * 0.15,
          ...samplePortraitScatter(),
        },
        light,
        spark,
      );
    }
  }

  return { groups, hasDepth: true };
}

export default function ParticleTrophy({ locale }) {
  return (
    <ParticleScene
      height={height}
      loadPoints={loadTrophyPoints}
      className="awards-trophy mx-auto w-[92%] max-w-[23.5rem]"
      label={
        locale === "en-US"
          ? "Animate the trophy particles"
          : "Animar as partículas do troféu"
      }
    />
  );
}
