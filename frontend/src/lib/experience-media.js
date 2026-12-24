export function experienceImageSettings(item) {
  const adjustment = item.imagemAjuste || "natural";
  // Preserve the existing mural crop until an editor chooses an adjustment.
  if (
    item.id === "exp-01" &&
    item.imagemFoco === undefined &&
    adjustment !== "contain"
  ) {
    return { adjustment: "cover", focus: 14 };
  }
  return { adjustment, focus: item.imagemFoco ?? 50 };
}

export function hasDefaultExperienceLogo(item) {
  return item.id === "exp-03" || /^matmov$/i.test(item.titulo);
}

export function hasSecondaryExperienceImage(item) {
  return (
    item.imagemDupla &&
    Boolean(item.imagemSecundariaId || item.imagemSecundariaUrl)
  );
}
