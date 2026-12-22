import { createHash } from "node:crypto";
import english from "../seed/content-en.json" with { type: "json" };
import experiences from "../seed/experiencias-en.json" with { type: "json" };
import sourceVersions from "../seed/content-en-source.json" with { type: "json" };
import { getAt, localizedDates, setAt, translatableFields } from "../../packages/i18n/index.js";
import { schemas } from "./schema.js";
import { identifyBlocks } from "./translate.js";

// Match only the source copy that the bundled English text translates.
function sourceVersion(kind, payload) {
  const fields = translatableFields(kind, payload).flatMap((field) => {
    const value = getAt(payload, field);
    if (field.startsWith("midias.") && !value) return [];
    return [[field, value]];
  });
  const serialized = JSON.stringify(fields, (key, value) => {
    if (key === "i18nId") return undefined;
    if (key === "attrs" && Object.keys(value).every((name) => name === "i18nId")) return undefined;
    return value;
  });
  return createHash("sha256").update(serialized).digest("hex");
}

function paragraphs(value) {
  return {
    type: "doc",
    content: [value].flat().map((text) => ({
      type: "paragraph",
      content: [{ type: "text", text }],
    })),
  };
}

export function translateSeed(kind, id, payload) {
  if (!payload || sourceVersion(kind, payload) !== sourceVersions[id]) return null;
  const translation = structuredClone(payload);
  if (kind === "experiencias") {
    const experience = experiences.find((item) => item.id === id);
    for (const field of translatableFields(kind, payload)) {
      setAt(translation, field, getAt(experience, field));
    }
  } else {
    for (const [field, text] of Object.entries(english[id])) {
      setAt(translation, field, getAt(payload, field)?.type === "doc" ? paragraphs(text) : text);
    }
  }
  return JSON.stringify(schemas[kind].parse(identifyBlocks(
    kind, localizedDates(kind, translation, "en-US"), identifyBlocks(kind, payload),
  )));
}

export function applySeedTranslations(db) {
  const find = db.prepare(`
    SELECT e.kind, e.draft, e.published FROM entries e
    LEFT JOIN entry_i18n i ON i.entry_id = e.id
    WHERE e.id = ? AND (i.source_locale IS NULL OR i.source_locale = 'pt-BR')
      AND i.draft_en IS NULL AND i.published_en IS NULL
      AND NOT EXISTS (SELECT 1 FROM translation_reviews WHERE subject = e.kind || ':' || e.id)
  `);
  const save = db.prepare(`
    INSERT INTO entry_i18n (entry_id, draft_en, published_en) VALUES (?, ?, ?)
    ON CONFLICT(entry_id) DO UPDATE SET draft_en = excluded.draft_en, published_en = excluded.published_en
  `);
  const revise = db.prepare("UPDATE entries SET revision = revision + 1 WHERE id = ?");
  db.transaction(() => {
    for (const id of Object.keys(sourceVersions)) {
      const row = find.get(id);
      if (!row) continue;
      const draftEn = translateSeed(row.kind, id, JSON.parse(row.draft));
      const publishedEn = translateSeed(row.kind, id, JSON.parse(row.published));
      if (draftEn || publishedEn) {
        save.run(id, draftEn, publishedEn);
        revise.run(id);
      }
    }
  })();
}
