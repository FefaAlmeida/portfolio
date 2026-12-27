import { z } from "zod";
import defaults from "../../packages/i18n/default-site.json" with { type: "json" };
import { validDocument } from "./schema.js";
import { identifyBlocks } from "./translate.js";
import previousCopy from "./previous-site-copy.json" with { type: "json" };

const previousOpening = {
  "pt-BR": "Busco minha primeira oportunidade profissional, com interesse em vagas de jovem aprendiz. Quero contribuir com projetos em equipe e seguir aprendendo na prática.",
  "en-US": "I’m looking for my first professional opportunity, including apprenticeships. I want to contribute to team projects and keep learning through hands-on work.",
};

const previousProjectsIntro = {
  "pt-BR": "Levo essa curiosidade para os meus projetos. Antes de pensar no que construir, procuro entender quem vai usar e o que posso facilitar no dia a dia dessas pessoas.",
  "en-US": "I bring that same curiosity to my projects. Before deciding what to build, I try to understand who will use it and what could make their day a little easier.",
};

const previousProjectsIntroEnding = {
  "pt-BR": "Ao construir um projeto, procuro compreender o problema desde a sua origem e dar a cada decisão um propósito dentro do conjunto.",
  "en-US": "When building a project, I try to understand the problem at its source and give each decision a purpose within the project as a whole.",
};

const previousShortProjectsIntros = {
  "pt-BR": [
    "Uso a tecnologia para dar forma a essas ideias, pensando em quem vai usar o que construo e no porquê de cada escolha.",
    "Uso a tecnologia para dar forma a essas ideias, pensando em quem vai usar o que construo e no porquê de cada escolha. Confira alguns dos projetos que desenvolvi durante o curso no SENAI.",
    "Uso a tecnologia para criar soluções que facilitem o dia a dia. Começo investigando as causas do problema e como ele afeta as pessoas.",
    "Uso a tecnologia para explorar a pergunta que vem depois do porquê. Agora que entendi como as partes se conectam, o que posso construir a partir daí?",
    "Uso a tecnologia para testar ideias que nascem de duas perguntas. Por que isso funciona assim? Como poderia funcionar melhor?",
    "Uso a tecnologia para transformar o que descubro ao investigar um problema em algo que as pessoas possam usar.",
  ],
  "en-US": [
    "I use technology to give these ideas shape, thinking about who will use what I build and why I make each choice.",
    "I use technology to give these ideas shape, thinking about who will use what I build and why I make each choice. Explore some of the projects I developed during my course at SENAI.",
    "I use technology to build solutions that make everyday life easier. I start by looking at what causes the problem and how it affects people.",
    "I use technology to explore the question that comes after why. Now that I see how the pieces fit together, what can I build from there?",
    "I use technology to test ideas that start with two questions. Why does this work the way it does? How could it work better?",
    "I use technology to turn what I learn from investigating a problem into something people can use.",
  ],
};

const previousExperienceIntros = {
  "pt-BR": [
    "A mesma vontade de resolver problemas que me levou à tecnologia também me aproximou de projetos de educação, comunicação e voluntariado.",
    "A mesma vontade de resolver problemas que me levou à tecnologia também aparece no modo como escrevo, ensino e organizo projetos com outras pessoas.",
  ],
  "en-US": [
    "The same drive to solve problems that drew me to technology also led me to projects in education, communication, and volunteering.",
    "The same drive to solve problems that drew me to technology also shapes how I write, teach, and organize projects with others.",
  ],
};

const previousOtherSkills = ["Git", "GitHub", "Canva", "OneDrive", "Word", "Excel", "PowerPoint"];

const previousHeroTitle = {
  "pt-BR": "Técnica em Desenvolvimento de Sistemas | Tecnologia, comunicação e gestão de projetos",
  "en-US": "Technical training in Systems Development | Technology, communications and project management",
};

const withoutBlockIds = (value) => JSON.stringify(value, (key, item) => {
  if (key === "i18nId") return undefined;
  if (key === "attrs" && item && Object.keys(item).every((name) => name === "i18nId")) return undefined;
  return item;
});

const line = z.string().trim().min(1).max(500);
const list = z.array(line).max(60).refine(items => new Set(items).size === items.length);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const resume = z.string().trim().max(2048).refine(value =>
  /^https?:\/\//i.test(value) ? z.string().url().safeParse(value).success : /^\/[\w.-]+\.pdf$/i.test(value));
const contactEmail = z.union([z.literal(""), z.email().max(254)]);
const contactLinkedin = z.string().trim().max(2048).regex(/^(?:https:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/[\w%.-]+\/?|)$/i);
const contactWhatsapp = z.string().trim().max(30).refine(value =>
  value === "" || /^[1-9]\d{7,14}$/.test(value.replace(/[\s()+.-]/g, "")));

export const siteSchema = z.object({
  introGreeting: z.string().trim().min(1).max(500).optional(),
  introName: z.string().trim().min(1).max(500).optional(),
  introSurname: z.string().trim().max(500).optional(),
  introDescription: z.custom(validDocument).optional(),
  heroPortraitId: z.string().uuid().nullable().optional(),
  heroPortraitAlt: z.string().trim().max(500).optional(),
  githubUrl: z.string().url().max(2048).refine(value => /^https?:\/\//i.test(value)).optional(),
  imagemId: z.string().uuid().nullable().optional(),
  imagemSecundariaId: z.string().uuid().nullable().optional(),
  imagemAlt: z.string().max(500).optional(),
  imagemSecundariaAlt: z.string().max(500).optional(),
  heroTitle: z.string().trim().min(1).max(500),
  aboutTitle: z.string().trim().min(1).max(500),
  aboutParagraphs: z.custom(validDocument),
  aboutImages: z.record(z.string().regex(/^[a-zA-Z0-9-]{1,64}$/), z.uuid()).optional(),
  projectsTitle: line.optional(),
  projectsIntro: line.optional(),
  experienceIntro: line.optional(),
  awardsIntro: line.optional(),
  skillsTitle: line.optional(),
  frontendSkillsTitle: line.optional(),
  backendSkillsTitle: line.optional(),
  databaseSkillsTitle: line.optional(),
  otherSkillsTitle: line.optional(),
  frontendSkills: list.optional(),
  backendSkills: list.optional(),
  databaseSkills: list.optional(),
  otherSkills: list.optional(),
  educationTitle: line.optional(),
  educationCoursesTitle: line.optional(),
  educationLanguagesTitle: line.optional(),
  educationPortraitId: z.string().uuid().nullable().optional(),
  educationPortraitAlt: z.string().trim().max(500).optional(),
  technicalCourse: line.optional(),
  technicalSchool: line.optional(),
  technicalStart: month.optional(),
  technicalEnd: month.optional(),
  secondaryCourse: line.optional(),
  secondarySchool: line.optional(),
  secondaryYear: z.string().regex(/^\d{4}$/).optional(),
  languages: list.optional(),
  contactTitle: line.optional(),
  contactDescription: line.optional(),
  contactEmail: contactEmail.optional(),
  contactLinkedin: contactLinkedin.optional(),
  contactWhatsapp: contactWhatsapp.optional(),
  resumePtUrl: resume.optional(),
  resumeEnUrl: resume.optional(),
  resumePtId: z.string().uuid().nullable().optional(),
  resumeEnId: z.string().uuid().nullable().optional(),
}).strict().refine(
  value => !value.technicalStart || !value.technicalEnd || value.technicalStart <= value.technicalEnd,
  { path: ["technicalEnd"], message: "O fim do curso deve ser igual ou posterior ao início." },
);
export function getSite(db) {
  const saved = db.prepare("SELECT value FROM i18n_settings WHERE key='site'").get();
  if (saved) {
    const site = JSON.parse(saved.value);
    const legacySite = !Object.hasOwn(site.draftByLocale["pt-BR"], "introName");
    for (const key of ["draftByLocale", "publishedByLocale"]) {
      site[key] = Object.fromEntries(Object.entries(defaults).map(([locale, value]) => {
        const existing = site[key]?.[locale];
        const updated = { ...value, ...existing };
        if (existing?.heroTitle === previousHeroTitle[locale]) {
          updated.heroTitle = value.heroTitle;
        }
        if ([
          previousProjectsIntro[locale],
          `${previousProjectsIntro[locale]} ${previousProjectsIntroEnding[locale]}`,
          ...previousShortProjectsIntros[locale],
        ].includes(existing?.projectsIntro)) {
          updated.projectsIntro = value.projectsIntro;
        }
        if (previousExperienceIntros[locale].includes(existing?.experienceIntro)) {
          updated.experienceIntro = value.experienceIntro;
        }
        if (JSON.stringify(existing?.otherSkills) === JSON.stringify(previousOtherSkills)) {
          updated.otherSkills = value.otherSkills;
        }
        const previousIntro = {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: previousOpening[locale] }] }],
        };
        if (!site.openingUpdated &&
            withoutBlockIds(existing?.introDescription) === withoutBlockIds(previousIntro)) {
          updated.introDescription = value.introDescription;
        }
        const { aboutParagraphs: earlierAbout, ...earlierFields } = previousCopy[locale];
        if (!site.storyMigrated) {
          for (const [field, previous] of Object.entries(earlierFields)) {
            if (withoutBlockIds(existing?.[field]) === withoutBlockIds(previous)) updated[field] = value[field];
          }
        }
        const legacyTitle = locale === "pt-BR" ? "Entre código, design e novas ideias." : "Code, design, and new ideas.";
        const originalAbout = withoutBlockIds(existing?.aboutParagraphs);
        const knownAbout = !site.storyMigrated && [earlierAbout, previousCopy.recentAboutCopy[locale], previousCopy.preStoryAboutCopy[locale]]
          .some(previous => withoutBlockIds(previous) === originalAbout);
        const legacyPhotoCopy = !site.storyMigrated && updated.aboutTitle === legacyTitle && existing?.aboutParagraphs?.content?.length === 3 &&
          withoutBlockIds(existing.aboutParagraphs.content.slice(1)) === withoutBlockIds(earlierAbout.content.slice(1));
        if (knownAbout || legacyPhotoCopy) {
          updated.aboutParagraphs = value.aboutParagraphs;
        }
        if (updated.aboutTitle === legacyTitle && (legacySite || knownAbout || legacyPhotoCopy)) {
          updated.aboutTitle = value.aboutTitle;
        }
        return [locale, identifyBlocks("paginas", updated)];
      }));
    }
    return site;
  }
  const pair = Object.fromEntries(Object.entries(defaults).map(([locale, value]) => [locale, identifyBlocks("paginas", value)]));
  return { revision: 1, storyMigrated: true, sourceLocale: "pt-BR", draftByLocale: pair, publishedByLocale: pair, protectedUnits: [], pendingUnits: [] };
}
export function saveSite(db, value) {
  db.prepare("INSERT OR REPLACE INTO i18n_settings(key,value) VALUES('site',?)").run(JSON.stringify({
    ...value, storyMigrated: true, openingUpdated: true,
  }));
}

export function restoreLegacyAboutCopy(db) {
  const saved = db.prepare("SELECT value FROM i18n_settings WHERE key='site'").get();
  if (!saved) return;
  const site = JSON.parse(saved.value);
  const locale = "pt-BR";
  const legacy = previousCopy[locale].aboutParagraphs.content;
  let changed = false;

  for (const field of ["draftByLocale", "publishedByLocale"]) {
    const page = site[field]?.[locale];
    const blocks = page?.aboutParagraphs?.content;
    const matchesLegacy = blocks?.length === legacy.length && blocks.every((block, index) => {
      const [node] = block.content || [];
      return block.type === "paragraph" && block.attrs?.textAlign === "justify" &&
        block.content?.length === 1 && node?.type === "text" && !node.marks?.length &&
        node.text === legacy[index].content[0].text;
    });
    if (matchesLegacy) {
      page.aboutParagraphs = defaults[locale].aboutParagraphs;
      changed = true;
    }
  }

  if (changed) {
    site.revision += 1;
    db.prepare("UPDATE i18n_settings SET value=? WHERE key='site'").run(JSON.stringify(site));
  }
}
