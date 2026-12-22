export const storyImages = [
  "/lupa-na-mao.webp",
  "/cerebro-particulas.webp",
  "/engrenagem-particulas.webp",
];

export function storyScene(id, index) {
  const original = /^about-([0-2])$/.exec(id);
  return original ? Number(original[1]) : index % storyImages.length;
}
