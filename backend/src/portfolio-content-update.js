import content from "../seed/content.json" with { type: "json" };
import projectsEn from "../seed/content-en.json" with { type: "json" };
import experiencesEn from "../seed/experiencias-en.json" with { type: "json" };
import { localizedDates } from "../../packages/i18n/index.js";

const previousPitch = {
  wisen: {
    "pt-BR": "Use notícias reais para entender conceitos, conectar acontecimentos e revisar o que aprendeu.",
    "en-US": "Use real news stories to understand concepts, connect events, and review what you’ve learned.",
  },
  "lector-hub": {
    "pt-BR": "Plataforma para gestão de acervos bibliográficos, conectando leitores e bibliotecários com controle de empréstimos e comunidade interativa.",
    "en-US": "A platform for managing library collections that connects readers and librarians through loan management and an interactive community.",
  },
};

const previousMatMov = {
  "pt-BR": "Dou aulas de ensino sociocultural a estudantes de escolas públicas e corrijo atividades de casa.",
  "en-US": "I teach sociocultural studies to public school students and grade homework.",
};

function updateEntry(serialized, id, locale) {
  if (!serialized) return serialized;
  const entry = JSON.parse(serialized);
  const original = JSON.stringify(entry);
  if (previousPitch[id] && previousPitch[id][locale] === entry.pitch) {
    const seed = locale === "pt-BR" ? content.projetos.find((item) => item.id === id) : projectsEn[id];
    entry.pitch = seed.pitch;
  }
  if (id === "exp-02" && (!entry.inicio || entry.inicio === "2025-07") &&
      (!entry.fim || entry.fim === "2025-12")) {
    const seed = content.experiencias.find((item) => item.id === id);
    entry.inicio = seed.inicio;
    entry.fim = seed.fim;
    localizedDates("experiencias", entry, locale);
  }
  if (id === "exp-03" && entry.fim === "present") {
    const seed = (locale === "pt-BR" ? content.experiencias : experiencesEn).find((item) => item.id === id);
    entry.fim = seed.fim;
    localizedDates("experiencias", entry, locale);
    const intro = entry.descricao?.content?.[0]?.content?.[0];
    if (intro?.text === previousMatMov[locale]) {
      intro.text = seed.descricao.content[0].content[0].text;
    }
  }
  const updated = JSON.stringify(entry);
  return updated === original ? serialized : updated;
}

export function updatePortfolioContent(db) {
  const find = db.prepare(`
    SELECT e.draft, e.published, i.draft_en, i.published_en
    FROM entries e LEFT JOIN entry_i18n i ON i.entry_id=e.id
    WHERE e.id=? AND NOT EXISTS (
      SELECT 1 FROM translation_reviews WHERE subject=e.kind || ':' || e.id
    )
  `);
  const save = db.prepare("UPDATE entries SET draft=?, published=?, revision=revision+1 WHERE id=?");
  const saveEnglish = db.prepare("UPDATE entry_i18n SET draft_en=?, published_en=? WHERE entry_id=?");
  for (const id of ["wisen", "lector-hub", "exp-02", "exp-03"]) {
    const row = find.get(id);
    if (!row) continue;
    const draft = updateEntry(row.draft, id, "pt-BR");
    const published = updateEntry(row.published, id, "pt-BR");
    const draftEn = updateEntry(row.draft_en, id, "en-US");
    const publishedEn = updateEntry(row.published_en, id, "en-US");
    if (draft !== row.draft || published !== row.published ||
        draftEn !== row.draft_en || publishedEn !== row.published_en) {
      save.run(draft, published, id);
      saveEnglish.run(draftEn, publishedEn, id);
    }
  }

  const order = db.prepare(`
    SELECT id, position FROM entries WHERE kind='projetos'
      AND id IN ('wisen','lector-hub','luminar','snack-point') ORDER BY position, id
  `).all();
  const ids = order.map(({ id }) => id).join(",");
  if (ids === "luminar,lector-hub,wisen,snack-point" || ids === "lector-hub,luminar,wisen,snack-point") {
    const move = db.prepare("UPDATE entries SET position=? WHERE id=?");
    ["wisen", "lector-hub", "luminar", "snack-point"].forEach((id, index) => {
      move.run(order[index].position, id);
    });
  }
}
