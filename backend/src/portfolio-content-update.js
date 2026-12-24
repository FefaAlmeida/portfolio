import { createHash } from "node:crypto";
import content from "../seed/content.json" with { type: "json" };
import projectsEn from "../seed/content-en.json" with { type: "json" };
import experiencesEn from "../seed/experiencias-en.json" with { type: "json" };
import publishedCopy from "../seed/published-copy-2026-12.json" with { type: "json" };
import { localizedDates } from "../../packages/i18n/index.js";
import { readReview, reviewKey, storeReview } from "./review.js";
import { schemas } from "./schema.js";
import { translateSeed } from "./seed-translations.js";
import { identifyBlocks } from "./translate.js";

const rolePitches = {
  wisen: {
    "pt-BR": "Pesquisei e desenvolvi uma plataforma de aprendizagem com notícias.",
    "en-US": "I researched and built a platform for learning from the news.",
  },
  "lector-hub": {
    "pt-BR": "Coordenei o projeto e atuei no back-end do sistema de empréstimos.",
    "en-US": "I coordinated the project and worked on the library system’s back end.",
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
  for (const id of ["exp-02", "exp-03"]) {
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

export function addNossaCasinhaSite(db) {
  const id = "exp-02";
  const row = db.prepare(`
    SELECT e.draft, e.published, i.draft_en, i.published_en
    FROM entries e LEFT JOIN entry_i18n i ON i.entry_id=e.id
    WHERE e.kind='experiencias' AND e.id=?
  `).get(id);
  if (!row) return;

  const { siteUrl } = content.experiencias.find((item) => item.id === id);
  const [draft, published, draftEn, publishedEn] = [
    row.draft, row.published, row.draft_en, row.published_en,
  ].map((serialized) => {
    if (!serialized) return serialized;
    const entry = JSON.parse(serialized);
    return entry.siteUrl ? serialized : JSON.stringify({ ...entry, siteUrl });
  });

  if (draft !== row.draft || published !== row.published ||
      draftEn !== row.draft_en || publishedEn !== row.published_en) {
    db.prepare("UPDATE entries SET draft=?, published=?, revision=revision+1 WHERE id=?")
      .run(draft, published, id);
    db.prepare("UPDATE entry_i18n SET draft_en=?, published_en=? WHERE entry_id=?")
      .run(draftEn, publishedEn, id);
  }
}

export function correctNossaCasinhaDates(db) {
  const kind = "experiencias";
  const id = "exp-02";
  const row = db.prepare(`
    SELECT e.draft, e.published, i.draft_en, i.published_en
    FROM entries e LEFT JOIN entry_i18n i ON i.entry_id=e.id
    WHERE e.kind=? AND e.id=?
  `).get(kind, id);
  if (!row) return;

  function correct(entry, locale) {
    if (entry?.inicio !== "2024-07" || entry.fim !== "2024-12") return entry;
    return localizedDates(kind, { ...entry, inicio: "2025-07", fim: "2025-12" }, locale);
  }

  const versions = [
    [row.draft, "pt-BR"],
    [row.published, "pt-BR"],
    [row.draft_en, "en-US"],
    [row.published_en, "en-US"],
  ];
  const [draft, published, draftEn, publishedEn] = versions.map(([serialized, locale]) => {
    if (!serialized) return serialized;
    const entry = JSON.parse(serialized);
    const corrected = correct(entry, locale);
    return corrected === entry ? serialized : JSON.stringify(corrected);
  });
  if (draft !== row.draft || published !== row.published ||
      draftEn !== row.draft_en || publishedEn !== row.published_en) {
    db.prepare("UPDATE entries SET draft=?, published=?, revision=revision+1 WHERE id=?")
      .run(draft, published, id);
    db.prepare("UPDATE entry_i18n SET draft_en=?, published_en=? WHERE entry_id=?")
      .run(draftEn, publishedEn, id);
  }

  const key = reviewKey(kind, id);
  const review = readReview(db, key);
  if (!review?.drafts) return;
  const drafts = Object.fromEntries(
    Object.entries(review.drafts).map(([locale, entry]) => [locale, correct(entry, locale)]),
  );
  if (Object.keys(drafts).some((locale) => drafts[locale] !== review.drafts[locale])) {
    storeReview(db, key, { ...review, drafts });
  }
}

function editorialValue(value) {
  if (Array.isArray(value)) return value.map(editorialValue);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value).sort()
      .filter((key) => key !== "i18nId" &&
        !(key === "attrs" && Object.keys(value.attrs).every((name) => name === "i18nId")))
      .map((key) => [key, editorialValue(value[key])]),
  );
}

function revisePublishedCopy(kind, serialized, fields, correspondingVersion) {
  if (!serialized || !fields) return serialized;
  const current = JSON.parse(serialized);
  const changes = Object.entries(fields).filter(([field, { previous }]) => {
    if (!Object.hasOwn(current, field)) return false;
    const value = JSON.stringify(editorialValue(current[field]));
    return createHash("sha256").update(value).digest("hex") === previous;
  });
  if (!changes.length) return serialized;

  const next = {
    ...current,
    ...Object.fromEntries(changes.map(([field, { value }]) => [field, value])),
  };
  return JSON.stringify(schemas[kind].parse(identifyBlocks(kind, next, correspondingVersion || current)));
}

export function updatePublishedCopy(db, copy = publishedCopy, revise = revisePublishedCopy) {
  // Match the previous public text field by field, ignoring internal editor IDs.
  const find = db.prepare(`
    SELECT e.draft, e.published, i.draft_en, i.published_en
    FROM entries e JOIN entry_i18n i ON i.entry_id=e.id
    WHERE e.kind=? AND e.id=? AND e.published IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM translation_reviews WHERE subject=e.kind || ':' || e.id)
  `);
  const save = db.prepare("UPDATE entries SET draft=?, published=?, revision=revision+1 WHERE id=?");
  const saveEnglish = db.prepare("UPDATE entry_i18n SET draft_en=?, published_en=? WHERE entry_id=?");
  for (const [kind, entries] of Object.entries(copy)) {
    for (const [id, fields] of Object.entries(entries)) {
      const row = find.get(kind, id);
      if (!row) continue;
      const pt = revise(kind, row.published, fields["pt-BR"]);
      const en = revise(kind, row.published_en, fields["en-US"], JSON.parse(pt));
      if (pt === row.published && en === row.published_en) continue;
      save.run(row.draft === row.published ? pt : row.draft, pt, id);
      saveEnglish.run(row.draft_en === row.published_en ? en : row.draft_en, en, id);
    }
  }
}

export function restoreProjectSummaries(db) {
  const projetos = Object.fromEntries(Object.entries(rolePitches).map(([id, pitches]) => {
    const project = content.projetos.find((item) => item.id === id);
    return [id, {
      "pt-BR": { previous: pitches["pt-BR"], summary: project.pitch },
      "en-US": { previous: pitches["en-US"], summary: projectsEn[id].pitch },
    }];
  }));
  updatePublishedCopy(db, { projetos }, (_kind, serialized, { previous, summary }) => {
    if (!serialized) return serialized;
    const entry = JSON.parse(serialized);
    return entry.pitch === previous ? JSON.stringify({ ...entry, pitch: summary }) : serialized;
  });
}

export function addWisenPaymentIntegration(db) {
  const projetos = {
    wisen: {
      "pt-BR": "A plataforma tem integração com o Mercado Pago para processar pagamentos.",
      "en-US": "The platform integrates with Mercado Pago to process payments.",
    },
  };
  updatePublishedCopy(db, { projetos }, (kind, serialized, text, correspondingVersion) => {
    if (!serialized) return serialized;
    const current = JSON.parse(serialized);
    if (/Mercado Pago/i.test(JSON.stringify(current.descricao))) return serialized;
    const next = {
      ...current,
      descricao: {
        type: "doc",
        content: [
          ...(current.descricao?.content || []),
          { type: "paragraph", content: [{ type: "text", text }] },
        ],
      },
    };
    return JSON.stringify(schemas[kind].parse(identifyBlocks(kind, next, correspondingVersion || current)));
  });
}

export function alignPublishedPortfolio(db) {
  const row = db.prepare(`
    SELECT e.draft, e.published, i.draft_en, i.published_en
    FROM entries e JOIN entry_i18n i ON i.entry_id=e.id
    WHERE e.id='wisen' AND e.kind='projetos' AND e.published IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM translation_reviews WHERE subject='projetos:wisen')
  `).get();
  if (row) {
    const current = JSON.parse(row.published);
    if (current.subtitulo === "Plataforma Adaptativa de Conhecimento Baseada em Eventos" &&
        current.tagDireita === "EM DESENVOLVIMENTO" && !current.linkDeploy) {
      const { id, imageFile, imagemBg, ...project } = content.projetos.find(({ id }) => id === "wisen");
      const editorial = identifyBlocks("projetos", schemas.projetos.parse(project));
      const publishedEn = translateSeed("projetos", id, editorial);
      if (!publishedEn) throw new Error("Tradução do Wisen incompatível com o conteúdo do portfólio.");
      const localizations = [
        { localized: editorial, before: row.published },
        { localized: JSON.parse(publishedEn), before: row.published_en || row.published },
      ].map(({ localized, before }) => {
        const { midias, capaId } = JSON.parse(before);
        return JSON.stringify(schemas.projetos.parse({ ...localized, midias, capaId }));
      });
      const [portuguese, english] = localizations;
      db.prepare("UPDATE entries SET draft=?, published=?, revision=revision+1 WHERE id=?")
        .run(row.draft === row.published ? portuguese : row.draft, portuguese, id);
      db.prepare("UPDATE entry_i18n SET draft_en=?, published_en=? WHERE entry_id=?")
        .run(row.draft_en === row.published_en ? english : row.draft_en, english, id);
    }
  }

  const experiences = db.prepare(`
    SELECT id, position FROM entries WHERE kind='experiencias'
      AND id IN ('exp-01','exp-02','exp-03','exp-04','exp-05') ORDER BY position, id
  `).all();
  if (experiences.map(({ id }) => id).join(",") === "exp-04,exp-05,exp-03,exp-02,exp-01") {
    const move = db.prepare("UPDATE entries SET position=? WHERE id=?");
    ["exp-01", "exp-02", "exp-04", "exp-05", "exp-03"].forEach((id, index) => {
      move.run(experiences[index].position, id);
    });
  }
}
