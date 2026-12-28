import layout from "@/components/portfolio/particle-intro.module.css";
import ParticleScene from "@/components/portfolio/particle-scene";
import {
  addParticle,
  createParticleGroups,
  portraitSize,
  samplePortraitScatter,
} from "@/components/portfolio/portrait-particles";

const height = 252;
const step = 1.42;
const elevation = 0.29;
const bookThickness = 29;
const footHeight = 136;
const footRadius = 26;
const cupProfile = [
  [9, 42],
  [14, 42],
  [17, 39],
  [28, 38],
  [44, 35],
  [58, 30],
  [70, 23],
  [80, 14],
  [87, 8],
  [99, 5],
  [111, 5],
  [117, 8],
  [121, 18],
  [126, 22],
  [130, footRadius],
  [134, footRadius],
  [footHeight, 24],
];

const books = [
  {
    y: footHeight + bookThickness,
    x: 4,
    angle: 0.12,
    width: 198,
    depth: 87,
    tone: 0.56,
  },
  { y: footHeight, x: 0, angle: -0.22, width: 184, depth: 82, tone: 0.68 },
];

function isBehindBook(x, y, z, book, sin, cos) {
  const turnSin = Math.sin(book.angle);
  const turnCos = Math.cos(book.angle);
  const offsets = [
    (x - book.x) * turnCos - z * turnSin,
    y - book.y - bookThickness / 2,
    (x - book.x) * turnSin + z * turnCos,
  ];
  const directions = [-cos * turnSin, -sin, cos * turnCos];
  const sizes = [book.width / 2, bookThickness / 2, book.depth / 2];
  let near = 0;
  let far = Infinity;
  for (let axis = 0; axis < offsets.length; axis++) {
    const a = (-sizes[axis] - offsets[axis]) / directions[axis];
    const b = (sizes[axis] - offsets[axis]) / directions[axis];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near < far;
}

function sampleSurface(width, length, sample) {
  const columns = Math.max(1, Math.ceil(width / step));
  const rows = Math.max(1, Math.ceil(length / step));
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      sample((column + Math.random()) / columns, (row + Math.random()) / rows);
    }
  }
}

function loadTrophyPoints() {
  const groups = createParticleGroups();
  const sin = Math.sin(elevation);
  const cos = Math.cos(elevation);

  function emit(x, y, z, tone, density = 1) {
    if (Math.random() > density) return;
    addParticle(
      groups,
      {
        x: portraitSize / 2 + x,
        y: 27 + y * cos + z * sin,
        depth: z * cos - (y - height / 2) * sin,
        radius: 0.29 + tone * 0.33 + Math.random() * 0.34,
        ...samplePortraitScatter(),
      },
      tone + (Math.random() - 0.5) * 0.32,
    );
  }

  for (const [index, { y, x, angle, width, depth, tone }] of books.entries()) {
    const turnSin = Math.sin(angle);
    const turnCos = Math.cos(angle);
    const spine = Math.sign(angle);
    const upperBooks = books.slice(index + 1);
    function point(across, down, front, light, density) {
      const worldX = x + across * turnCos + front * turnSin;
      const worldY = y + down;
      const worldZ = front * turnCos - across * turnSin;
      if (
        upperBooks.some((book) =>
          isBehindBook(worldX, worldY, worldZ, book, sin, cos),
        )
      )
        return;
      emit(worldX, worldY, worldZ, light, density);
    }

    sampleSurface(width, depth, (u, v) => {
      const across = (u - 0.5) * width;
      const front = (v - 0.5) * depth;
      const border = Math.min(
        u * width,
        (1 - u) * width,
        v * depth,
        (1 - v) * depth,
      );
      const distanceFromFoot = Math.hypot(across, front);
      const supportsTrophy = upperBooks.length === 0;
      if (supportsTrophy && distanceFromFoot < 24) return;
      const shadow = supportsTrophy
        ? 0.23 * Math.exp(-(((distanceFromFoot - 24) / 7) ** 2))
        : 0;
      const edge = border < 2.5;
      point(
        across,
        0,
        front,
        tone - 0.21 - shadow + (edge ? 0.23 : 0),
        edge ? 1 : 0.8,
      );
    });

    for (const cover of [0, bookThickness - 3]) {
      sampleSurface(width, 3, (u, v) => {
        point((u - 0.5) * width, cover + v * 3, depth / 2, tone + 0.19);
      });
      sampleSurface(depth, 3, (u, v) => {
        point((-spine * width) / 2, cover + v * 3, (u - 0.5) * depth, tone);
      });
    }

    const pageHeight = bookThickness - 6;
    sampleSurface(width - 6, pageHeight, (u, v) => {
      const grain = Math.sin(v * 52) * 0.11;
      const band = (u > 0.08 && u < 0.1) || (u > 0.9 && u < 0.92);
      const light =
        spine > 0
          ? tone - 0.04 + (band ? 0.23 : 0) + 0.13 * Math.sin(v * Math.PI)
          : 0.77 + grain;
      point(
        (u - 0.5) * (width - 6),
        3 + v * pageHeight,
        depth / 2 - (spine > 0 ? 1 : 3),
        light,
        band && spine > 0 ? 1 : 0.87,
      );
    });
    sampleSurface(depth - 6, pageHeight, (u, v) => {
      const grain = Math.sin(v * 52) * 0.11;
      point(
        -spine * (width / 2 - 3),
        3 + v * pageHeight,
        (u - 0.5) * (depth - 6),
        spine > 0 ? 0.67 + grain : tone - 0.14,
        0.87,
      );
    });
  }

  function sampleCup(rim, outer) {
    for (let index = 1; index < rim.length; index++) {
      const [top, topRadius] = rim[index - 1];
      const [bottom, bottomRadius] = rim[index];
      sampleSurface(
        Math.PI * Math.max(topRadius, bottomRadius),
        Math.hypot(bottom - top, bottomRadius - topRadius),
        (u, v) => {
          const angle = (u - 0.5) * Math.PI + (outer ? 0 : Math.PI);
          const radius = topRadius + v * (bottomRadius - topRadius);
          const x = radius * Math.sin(angle);
          const z = radius * Math.cos(angle);
          const highlight = Math.exp(-(((x + radius * 0.38) / 13) ** 2));
          const y = top + v * (bottom - top);
          const edge = u < 0.07 || u > 0.93 || y > 129;
          const footRim = y > 129 && y < 132 ? 0.22 : 0;
          emit(
            x,
            y,
            z,
            outer
              ? 0.46 + 0.4 * highlight + (index < 3 ? 0.12 : 0) + footRim
              : 0.27 + 0.11 * highlight,
            outer && edge ? 1 : 0.83,
          );
        },
      );
    }
  }

  sampleCup(
    [
      [9, 41],
      [12, 38],
      [25, 36],
    ],
    false,
  );
  sampleCup(cupProfile, true);
  sampleSurface(2 * Math.PI * 40, 3, (u, v) => {
    const angle = u * 2 * Math.PI;
    const radius = 39 + v * 3;
    emit(radius * Math.sin(angle), 9 + v, radius * Math.cos(angle), 0.84);
  });

  for (const side of [-1, 1]) {
    sampleSurface(78, 9, (u, v) => {
      const back = 1 - u;
      const x =
        38 * back ** 3 +
        83 * 3 * back ** 2 * u +
        66 * 3 * back * u ** 2 +
        25 * u ** 3;
      const y =
        26 * back ** 3 +
        9 * 3 * back ** 2 * u +
        62 * 3 * back * u ** 2 +
        64 * u ** 3;
      const angle = (v - 0.5) * Math.PI;
      emit(
        side * (x + 3.5 * Math.sin(angle)),
        y + 1.8 * Math.sin(angle),
        3.5 * Math.cos(angle),
        0.52 + 0.3 * Math.cos(angle),
      );
    });
  }

  return { groups, hasDepth: true };
}

export default function ParticleTrophy({
  locale,
  sceneRef,
  onFormationChange,
}) {
  return (
    <ParticleScene
      height={height}
      loadPoints={loadTrophyPoints}
      tiltStrength={0.55}
      sceneRef={sceneRef}
      onFormationChange={onFormationChange}
      className={layout.visual}
      label={
        locale === "en-US"
          ? "Animate the trophy particles"
          : "Animar as partículas do troféu"
      }
    />
  );
}
