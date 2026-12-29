"use client";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BriefcaseBusiness,
  ChevronDown,
  Code2,
  Eye,
  FileUp,
  FolderOpen,
  GraduationCap,
  House,
  ImagePlus,
  LogOut,
  Mail,
  Menu,
  Pencil,
  Plus,
  Redo2,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  Undo2,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { storyImages, storyScene } from "@/components/sobreMim/story-images";
import defaults from "@/i18n/default-site.json";
import { useI18n } from "@/i18n/provider";
import { projectCover } from "@/lib/project-media";
import { portfolioSections } from "@/lib/sections";
import ChipInput from "./chip-input";
import ConfirmDialog from "./confirm-dialog";
import { draftFingerprint } from "./draft-state";
import TextEditor from "./editor";
import ExperienceFields from "./experience-fields";
import LocalizationSettings from "./localization-settings";
import DraftPreview from "./preview";
import ProjectDates, { withProjectPeriod } from "./project-dates";
import ProjectEditor, { validateProjectForm } from "./project-editor";
import { projectPayload } from "./project-profiles";
import SortableList from "./sortable-list";
import TranslationReview from "./translation-review";
import useDraftHistory from "./use-draft-history";

const sections = {
  ...Object.fromEntries(portfolioSections.map(({ id, label }) => [id, label])),
  sobre: "Sobre mim",
  "projetos-secao": "Apresentação dos projetos",
  "experiencias-secao": "Apresentação da experiência",
  "premios-secao": "Apresentação dos reconhecimentos",
};
const listSections = {
  projetos: "projetos-secao",
  experiencias: "experiencias-secao",
  premios: "premios-secao",
};
const itemLabels = {
  projetos: { singular: "projeto", createPrefix: "Novo" },
  experiencias: { singular: "experiência", createPrefix: "Nova" },
  premios: { singular: "prêmio", createPrefix: "Novo" },
};
const sectionIcons = {
  inicio: House,
  sobre: UserRound,
  projetos: FolderOpen,
  experiencias: BriefcaseBusiness,
  premios: Award,
  competencias: Code2,
  educacao: GraduationCap,
  contato: Mail,
};
const sectionDescriptions = {
  inicio: "Nome, apresentação e retrato exibidos no início do portfólio.",
  projetos: "Os projetos, as ideias e as soluções que contam sua história.",
  experiencias: "Edite os textos e as imagens de cada item da linha do tempo.",
  premios: "Reconhecimentos e conquistas que merecem estar em destaque.",
};
const skillGroups = [
  ["frontendSkills", "Front-end", "Título do grupo de front-end"],
  ["backendSkills", "Back-end", "Título do grupo de back-end"],
  ["databaseSkills", "Banco de dados", "Título do grupo de bancos de dados"],
  ["otherSkills", "Ferramentas", "Título do grupo de ferramentas"],
];
const portraitSources = {
  heroPortraitId: "/foto_sobre_secundaria.jpeg",
  educationPortraitId: "/fernanda-formatura-rosa.webp",
};
const resumeFiles = {
  resumePtId: "resumePtUrl",
  resumeEnId: "resumeEnUrl",
};
const imageTypes = "image/jpeg,image/png,image/webp";
const doc = () => ({ type: "doc", content: [{ type: "paragraph" }] });
function blank(kind) {
  if (kind === "projetos")
    return {
      titulo: "",
      subtitulo: "",
      descricao: doc(),
      midias: [],
      capaId: null,
      tagDireita: "EM DESENVOLVIMENTO",
      tecnologias: [],
      problema: doc(),
      solucao: doc(),
      linkGithub: "",
      linkDeploy: "",
      detalhes: {
        fim: "present",
        periodo: "Presente",
        tipo: "",
        modeloNegocio: doc(),
        diferencial: doc(),
        cicloAprendizado: "",
        perfis: [{ categoria: "usuario", nome: "", funcionalidades: [] }],
        aplicacoes: [],
      },
    };
  if (kind === "experiencias")
    return {
      titulo: "",
      imagemId: null,
      categoria: "",
      periodo: "",
      papel: "",
      descricao: doc(),
    };
  return {
    titulo: "",
    categoria: "",
    ano: new Date().getFullYear(),
    instituicao: "",
    descricao: doc(),
    credencialId: null,
    credencialUrl: "",
  };
}
function normalize(value) {
  if (Array.isArray(value))
    return value
      .map((item) => (typeof item === "string" ? item.trim() : normalize(item)))
      .filter((item) => item !== "");
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, normalize(v)]),
    );
  return value;
}
async function request(path, { method = "GET", body, csrf, signal } = {}) {
  const headers = {};
  if (csrf) headers["x-csrf-token"] = csrf;
  if (body && !(body instanceof FormData))
    headers["content-type"] = "application/json";
  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body:
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    signal,
  });
  const result = await response
    .json()
    .catch(() => ({ error: "Não foi possível concluir a operação." }));
  if (!response.ok)
    throw Object.assign(new Error(result.error || "A operação falhou."), {
      status: response.status,
    });
  return result;
}
export default function AdminPanel({ publicUrl = "/", contactDefaults = {} }) {
  const {
    ui,
    locale: interfaceLocale,
    setLocale: setInterfaceLocale,
  } = useI18n();
  const [session, setSession] = useState(null),
    [kind, setKind] = useState("inicio");
  const isSite = !Object.hasOwn(itemLabels, kind);
  const parentSection = Object.keys(listSections).find(
    (section) => listSections[section] === kind,
  );
  const itemLabel = itemLabels[kind] || itemLabels.projetos;
  const createLabel = `${ui(itemLabel.createPrefix)} ${ui(itemLabel.singular)}`;
  const [items, setItems] = useState([]),
    [selected, setSelected] = useState(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [contentLocale, setContentLocale] = useState("pt-BR");
  const [imageColors, setImageColors] = useState({});
  const [projectStep, setProjectStep] = useState(0);
  const {
    draft,
    setDraft,
    changeDraft,
    acceptSaved,
    undo,
    redo,
    undoCount,
    redoCount,
    breakGroup,
  } = useDraftHistory({
    context: kind === "projetos" && !selected?.id ? projectStep : null,
    onRestore: (step) => {
      if (kind === "projetos" && !selected?.id && step !== null)
        setProjectStep(step);
    },
  });
  const [baseline, setBaseline] = useState(null),
    [previewOpen, setPreviewOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(false);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [navigationOpen, setNavigationOpen] = useState(false);
  const navigationToggle = useRef(null);
  const main = useRef(null);
  const filterDialog = useRef(null);
  const deleteReturnFocus = useRef(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  const discardReturnFocus = useRef(null);
  const discardResolver = useRef(null);
  const createButton = useRef(null);
  const [pendingFilter, setPendingFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const dirty =
    draft !== null && draftFingerprint(projectPayload(draft)) !== baseline;
  useEffect(() => {
    const controller = new AbortController();
    request("/auth/session", { signal: controller.signal })
      .then(setSession)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, []);
  function acceptContent(result) {
    if (isSite) {
      const initial = {
        ...defaults[contentLocale],
        ...result.draftByLocale[contentLocale],
      };
      setSelected(result);
      setDraft(initial);
      setBaseline(draftFingerprint(initial));
    } else setItems(result);
  }
  const onContentLoaded = useEffectEvent(acceptContent);
  useEffect(() => {
    if (!session?.authenticated) return;
    const controller = new AbortController();
    setLoading(true);
    request(isSite ? "/admin/i18n/site" : `/admin/${kind}`, {
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) onContentLoaded(result);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [kind, isSite, session?.authenticated]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  async function run(action) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      return await action();
    } catch (e) {
      setError(e.message);
      if (e.status === 401 || e.status === 403) {
        const fresh = await request("/auth/session").catch(() => null);
        if (fresh) setSession(fresh);
      }
    } finally {
      setBusy(false);
    }
  }
  const mutation = (path, method, body) =>
    request(path, { method, body, csrf: session?.csrf });
  const refresh = async () => {
    if (!isSite) setItems(await request(`/admin/${kind}`));
  };
  function leave() {
    if (!dirty) return Promise.resolve(true);
    discardReturnFocus.current = document.activeElement;
    setDiscardOpen(true);
    return new Promise((resolve) => {
      discardResolver.current = resolve;
    });
  }
  function resolveDiscard(confirmed) {
    setDiscardOpen(false);
    discardResolver.current?.(confirmed);
    discardResolver.current = null;
  }
  function scrollToAdminTop() {
    main.current?.scrollTo({ top: 0, behavior: "instant" });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function backToList() {
    if (!(await leave())) return false;
    setSelected(null);
    setDraft(null);
    setBaseline(null);
    scrollToAdminTop();
    return true;
  }
  function closeNavigation() {
    if (!navigationOpen) return;
    setNavigationOpen(false);
    const toggle = navigationToggle.current;
    if (!toggle?.getClientRects().length) return;
    if (discardReturnFocus.current?.closest("#admin-sidebar-menu")) {
      discardReturnFocus.current = toggle;
    }
    toggle.focus();
  }
  async function selectSection(next) {
    closeNavigation();
    if (next === kind) {
      if (draft && !isSite && !(await backToList())) return;
      return;
    }
    if (!(await leave())) return;
    setKind(next);
    setSelected(null);
    setDraft(null);
    setBaseline(null);
    setItems([]);
    setSearch("");
    setStatusFilter("all");
    setError("");
    setNotice("");
    scrollToAdminTop();
  }
  async function edit(row) {
    if (!(await leave())) return;
    if (row?.draft?.imagemId && row.imagemBg)
      setImageColors((colors) => ({
        ...colors,
        [row.draft.imagemId]: row.imagemBg,
      }));
    setSelected(row || { id: null });
    const locale =
      row && !row.draftByLocale?.[contentLocale]
        ? row.sourceLocale || "pt-BR"
        : contentLocale;
    setContentLocale(locale);
    const initial = {
      ...structuredClone(
        row?.draftByLocale?.[locale] || row?.draft || blank(kind),
      ),
      visibilidade: row?.visibilidade || "privado",
    };
    if (
      kind === "projetos" &&
      initial.tagDireita === "EM DESENVOLVIMENTO" &&
      !initial.detalhes?.fim
    ) {
      const details = initial.detalhes || {};
      initial.detalhes = withProjectPeriod({ ...details, fim: "present" });
      if (!details.inicio && details.periodo) {
        initial.detalhes.periodo = details.periodo;
      }
    }
    setProjectStep(0);
    setDraft(initial);
    setBaseline(draftFingerprint(projectPayload(initial)));
    setError("");
    setNotice("");
    scrollToAdminTop();
  }
  function update(key, value, group = null) {
    changeDraft((old) => {
      const next = { ...old, [key]: value };
      if (key === "tagDireita") {
        const fim = old.detalhes?.fim;
        if (value === "FINALIZADO" && (!fim || fim === "present")) {
          next.detalhes = withProjectPeriod({ ...old.detalhes, fim: "" });
        } else if (value === "EM DESENVOLVIMENTO" && !fim) {
          next.detalhes = withProjectPeriod({
            ...old.detalhes,
            fim: "present",
          });
        }
      }
      return next;
    }, group);
  }
  function detail(key, value, group = null) {
    update("detalhes", { ...draft.detalhes, [key]: value }, group);
  }
  function field(
    key,
    label,
    {
      textarea = false,
      type = "text",
      required = false,
      maxLength = 500,
      details = false,
      fallback = "",
      pattern = type === "url" ? "https?://.*" : undefined,
      min = type === "number" ? 1900 : undefined,
      max = type === "number" ? 2200 : undefined,
    } = {},
  ) {
    const value = details ? draft.detalhes[key] : draft[key];
    const props = {
      id: key,
      value: value ?? fallback,
      required,
      maxLength,
      onChange: (e) =>
        (details ? detail : update)(
          key,
          type === "number"
            ? e.target.value === ""
              ? ""
              : Number(e.target.value)
            : e.target.value,
          ["text", "url", "email", "tel"].includes(type) ? key : null,
        ),
    };
    return (
      <label className="admin-field" key={key} htmlFor={key}>
        <span>
          {ui(label)}
          {required && <span aria-hidden="true"> *</span>}
        </span>
        {textarea ? (
          <textarea {...props} rows={3} />
        ) : (
          <input {...props} type={type} pattern={pattern} min={min} max={max} />
        )}
      </label>
    );
  }
  function chips(key, label) {
    return (
      <ChipInput
        key={key}
        label={ui(label)}
        value={draft[key]}
        disabled={busy}
        onChange={(items) => update(key, items)}
      />
    );
  }
  function rich(key, label, details = false) {
    return (
      <div className="admin-field" key={key}>
        <span>{ui(label)}</span>
        <TextEditor
          disabled={busy}
          pendingIds={(selected?.pendingUnits || [])
            .filter((unit) =>
              unit.startsWith(`${details ? "detalhes." : ""}${key}.content.@`),
            )
            .map((unit) => unit.split("@").at(-1))}
          value={details ? draft.detalhes[key] : draft[key]}
          label={ui(label)}
          onChange={(value, typing) =>
            (details ? detail : update)(key, value, typing ? key : null)
          }
        />
      </div>
    );
  }
  function updateAboutCard(id, value, typing) {
    const [first, ...rest] = value.content || [];
    const blocks = [first || { type: "paragraph" }, ...rest].map(
      (block, index) => ({
        ...block,
        attrs: {
          ...block.attrs,
          i18nId: index === 0 ? id : crypto.randomUUID(),
        },
      }),
    );
    changeDraft(
      (old) => ({
        ...old,
        aboutParagraphs: {
          type: "doc",
          content: old.aboutParagraphs.content.flatMap((block) =>
            block.attrs.i18nId === id ? blocks : [block],
          ),
        },
      }),
      typing && blocks.length === 1 ? id : null,
    );
  }
  function addAboutCard() {
    const block = { type: "paragraph", attrs: { i18nId: crypto.randomUUID() } };
    update("aboutParagraphs", {
      type: "doc",
      content: [...(draft.aboutParagraphs.content || []), block],
    });
  }
  function removeAboutCard(id) {
    update("aboutParagraphs", {
      type: "doc",
      content: draft.aboutParagraphs.content.filter(
        (block) => block.attrs.i18nId !== id,
      ),
    });
  }
  async function save() {
    if (isSite) {
      const row = await mutation("/admin/i18n/site", "PUT", {
        locale: contentLocale,
        revision: selected.revision,
        draft: normalize(draft),
      });
      const saved = {
        ...defaults[contentLocale],
        ...row.draftByLocale[contentLocale],
      };
      setSelected(row);
      acceptSaved(saved);
      setBaseline(draftFingerprint(saved));
      if (row.review) setReviewOpen(true);
      setNotice(
        ui(
          row.pendingUnits?.length
            ? "Rascunho salvo. A publicação anterior continua visível até a revisão."
            : "Textos salvos.",
        ),
      );
      return;
    }
    const { visibilidade, ...payload } = normalize(projectPayload(draft));
    const row = selected.id
      ? await mutation(`/admin/${kind}/${selected.id}`, "PUT", {
          draft: payload,
          locale: contentLocale,
          visibilidade,
          revision: selected.revision,
        })
      : await mutation(`/admin/${kind}`, "POST", {
          ...payload,
          visibilidade,
          locale: contentLocale,
          sourceLocale: contentLocale,
        });
    const saved = {
      ...structuredClone(row.draftByLocale?.[contentLocale] || row.draft),
      visibilidade: row.visibilidade,
      ...(draft._inactiveProfiles
        ? { _inactiveProfiles: draft._inactiveProfiles }
        : {}),
    };
    setSelected(row);
    if (row.review) setReviewOpen(true);
    acceptSaved(saved);
    setBaseline(draftFingerprint(projectPayload(saved)));
    await refresh();
    setNotice(
      ui(
        row.pendingUnits?.length
          ? "Rascunho salvo. A publicação anterior continua visível até a revisão."
          : "Item salvo.",
      ),
    );
  }
  function switchContentLocale(nextLocale) {
    if (nextLocale === contentLocale || dirty || busy) return;
    const next =
      isSite || selected?.id
        ? selected.draftByLocale?.[nextLocale]
        : blank(kind);
    setContentLocale(nextLocale);
    const normalized = isSite
      ? { ...defaults[nextLocale], ...structuredClone(next) }
      : {
          ...structuredClone(next || blank(kind)),
          visibilidade:
            selected?.visibilidade || draft?.visibilidade || "privado",
        };
    setDraft(normalized);
    setBaseline(draftFingerprint(projectPayload(normalized)));
  }
  async function upload(files, accept, onUpload) {
    if (!files.length) return;
    await run(async () => {
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024)
          throw new Error(ui("O arquivo deve ter no máximo 10 MB."));
        if (file.type && !accept.split(",").includes(file.type))
          throw new Error(ui("Selecione um arquivo no formato indicado."));
      }
      for (const file of files) {
        const form = new FormData();
        form.append("file", file);
        const result = await mutation("/admin/uploads", "POST", form);
        if (result.imagemBg)
          setImageColors((colors) => ({
            ...colors,
            [result.id]: result.imagemBg,
          }));
        if (!accept.split(",").includes(result.mime))
          throw new Error(ui("Selecione um arquivo no formato indicado."));
        onUpload(result.id);
        setNotice(ui("Arquivo enviado. Salve o item para vinculá-lo."));
      }
    });
  }
  function fileField(
    key,
    label,
    {
      original = portraitSources[key],
      assetId = draft[key],
      onChange = (id) => update(key, id),
      image = Boolean(original) ||
        ["imagemId", "imagemSecundariaId"].includes(key),
      multiple = false,
    } = {},
  ) {
    const isResume = Object.hasOwn(resumeFiles, key);
    const isImage = !isResume && image;
    const accept = isImage
      ? imageTypes
      : isResume
        ? "application/pdf"
        : `${imageTypes},application/pdf`;
    const source = assetId ? `/api/media/${assetId}` : original;
    return (
      <div className="admin-field admin-upload" key={key}>
        <label htmlFor={key}>{ui(label)}</label>
        <small>
          {isImage
            ? "JPEG, PNG, WebP"
            : isResume
              ? "PDF"
              : "JPEG, PNG, WebP, PDF"}{" "}
          {ui("· até 10 MB")}
        </small>
        <div className="upload-control">
          {isResume ? (
            <FileUp aria-hidden="true" />
          ) : (
            <ImagePlus aria-hidden="true" />
          )}
          <input
            id={key}
            type="file"
            accept={accept}
            multiple={multiple}
            disabled={busy}
            onChange={(e) => {
              upload(Array.from(e.target.files || []), accept, (id) => {
                if (key === "credencialId") {
                  changeDraft((old) => ({
                    ...old,
                    credencialId: id,
                    credencialUrl: "",
                  }));
                } else onChange(id);
              });
              e.target.value = "";
            }}
          />
        </div>
        {source && (
          <div className="file-preview">
            {isImage ? (
              // biome-ignore lint/performance/noImgElement: private previews require the session cookie on the original media request.
              <img src={source} alt={ui(label)} />
            ) : (
              <a href={source} target="_blank" rel="noreferrer">
                {ui(
                  isResume && !assetId
                    ? "Ver PDF atual ↗"
                    : "Ver arquivo enviado ↗",
                )}
              </a>
            )}
            {(!isResume || assetId) && (
              <button
                type="button"
                disabled={busy || !assetId}
                onClick={() => onChange(null)}
              >
                {ui(
                  isImage && original
                    ? "Restaurar imagem original"
                    : "Remover arquivo",
                )}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }
  function resumeFields() {
    return (
      <fieldset className="admin-resumes">
        <legend>{ui("Currículos em PDF")}</legend>
        <p className="field-hint">
          {ui(
            "Estes arquivos aparecem no início e no contato. Você pode enviar um PDF ou informar um link.",
          )}
        </p>
        <div className="field-grid">
          {Object.entries(resumeFiles).map(([key, link]) => (
            <div key={key}>
              {fileField(
                key,
                key === "resumePtId"
                  ? "PDF do currículo em português"
                  : "PDF do currículo em inglês",
                { original: draft[link] },
              )}
              {!draft[key] &&
                field(
                  link,
                  key === "resumePtId"
                    ? "Link do currículo em português"
                    : "Link do currículo em inglês",
                  { required: true, maxLength: 2048 },
                )}
            </div>
          ))}
        </div>
      </fieldset>
    );
  }
  async function reorder(next) {
    const previous = items;
    setItems(next);
    try {
      await mutation(`/admin/${kind}/order`, "PUT", {
        ids: next.map((item) => item.id),
      });
      return true;
    } catch (e) {
      setItems((current) => (current === next ? previous : current));
      setError(e.message);
      return false;
    }
  }
  function deleteItem(row) {
    deleteReturnFocus.current = document.activeElement;
    setPendingDelete({
      row,
      title: localizedDraft(row).titulo,
    });
  }
  function confirmDelete() {
    const { row } = pendingDelete;
    setPendingDelete(null);
    run(async () => {
      await mutation(`/admin/${kind}/${row.id}`, "DELETE", {
        revision: row.revision,
      });
      await refresh();
      setNotice(ui("Item excluído."));
      requestAnimationFrame(() => createButton.current?.focus());
    });
  }
  const messages = (
    <div className="admin-messages" aria-live="polite">
      {error && (
        <p role="alert" className="admin-error">
          {ui(error)}
        </p>
      )}
      {notice && <output className="admin-notice">{notice}</output>}
    </div>
  );
  const languagePicker = (
    <label className="admin-field">
      {ui("Idioma da interface")}
      <select
        value={interfaceLocale}
        onChange={(event) => setInterfaceLocale(event.target.value)}
      >
        <option value="pt-BR">Português</option>
        <option value="en-US">English</option>
      </select>
    </label>
  );
  if (!session)
    return (
      <main className="admin-login">
        {languagePicker}
        <h1>{ui("Administração")}</h1>
        {error ? (
          <>
            {messages}
            <button type="button" onClick={() => window.location.reload()}>
              {ui("Tentar novamente")}
            </button>
          </>
        ) : (
          <p>{ui("Carregando…")}</p>
        )}
      </main>
    );
  if (!session.authenticated)
    return (
      <main className="admin-login">
        <svg
          className="admin-brand-logo"
          viewBox="7 7 50 50"
          aria-hidden="true"
        >
          <use href="/portfolio-monogram.svg#monogram" />
        </svg>
        <h1>{ui("Bem-vinda de volta")}</h1>
        <p>{ui("Entre para cuidar do seu portfólio.")}</p>
        {messages}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const result = await mutation("/auth/login", "POST", {
                email,
                password,
              });
              setSession(result);
              setPassword("");
            });
          }}
        >
          <fieldset disabled={busy}>
            <label className="admin-field">
              {ui("E-mail")}
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="admin-field">
              {ui("Senha")}
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button className="primary" type="submit">
              {busy ? ui("Entrando…") : ui("Entrar")}
            </button>
          </fieldset>
        </form>
      </main>
    );
  function localizedDraft(row) {
    return row.draftByLocale?.[contentLocale] || row.draft;
  }
  const filteredItems = items.filter(
    (row) => statusFilter === "all" || row.visibilidade === statusFilter,
  );
  const visibleItems = filteredItems.filter((row) =>
    localizedDraft(row)
      .titulo.toLocaleLowerCase("pt-BR")
      .includes(search.toLocaleLowerCase("pt-BR")),
  );
  const publishedCount = items.filter(
    (row) => row.visibilidade === "publico",
  ).length;
  function formatCount(count) {
    if (loading) return "—";
    return count === 0 ? "0" : String(count).padStart(2, "0");
  }
  const publicSection = parentSection || kind;
  const publicHref =
    publicUrl.replace(/\/$/, "") +
    (contentLocale === "en-US" ? "/en" : "/") +
    (publicSection === "premios" ? "" : `#${publicSection}`);
  return (
    <>
      <TranslationReview
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        row={selected}
        kind={isSite ? "paginas" : kind}
        mutation={mutation}
        onUpdate={async (row) => {
          setSelected(row);
          if (!row.review) setNotice(ui("Item salvo."));
          const next = isSite
            ? {
                ...defaults[contentLocale],
                ...row.draftByLocale[contentLocale],
              }
            : {
                ...structuredClone(
                  row.draftByLocale?.[contentLocale] || row.draft,
                ),
                visibilidade: row.visibilidade,
                ...(draft._inactiveProfiles
                  ? { _inactiveProfiles: draft._inactiveProfiles }
                  : {}),
              };
          acceptSaved(next);
          setBaseline(draftFingerprint(projectPayload(next)));
          await refresh();
        }}
      />
      <ConfirmDialog
        open={discardOpen}
        title={ui("Descartar as alterações?")}
        description={ui(
          "Você tem alterações não salvas. Se sair agora, elas serão perdidas.",
        )}
        cancelLabel={ui("Cancelar")}
        confirmLabel={ui("Confirmar")}
        onCancel={() => resolveDiscard(false)}
        onConfirm={() => resolveDiscard(true)}
        returnFocus={discardReturnFocus}
      />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        destructive
        title={ui("Excluir este item?")}
        description={
          <>
            {ui("Você está prestes a excluir")}{" "}
            <strong>“{pendingDelete?.title}”</strong>
            {ui(
              ". Esta ação é definitiva e não pode ser desfeita pelo painel.",
            )}
          </>
        }
        cancelLabel={ui("Cancelar")}
        confirmLabel={ui("Excluir")}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        returnFocus={deleteReturnFocus}
      />
      <div
        className="admin-workspace"
        onBlurCapture={breakGroup}
        onKeyDownCapture={(event) => {
          if (
            navigationOpen &&
            event.key === "Escape" &&
            !discardOpen &&
            event.target.closest?.(".admin-sidebar")
          ) {
            event.preventDefault();
            closeNavigation();
            return;
          }
          if (
            !draft ||
            previewOpen ||
            discardOpen ||
            pendingDelete ||
            event.nativeEvent.isComposing ||
            event.altKey ||
            !(event.ctrlKey || event.metaKey)
          )
            return;
          const key = event.key.toLowerCase();
          if (key !== "z" && key !== "y") return;
          event.preventDefault();
          event.stopPropagation();
          if (busy) return;
          if (key === "y" || event.shiftKey) redo();
          else undo();
        }}
      >
        <aside className="admin-sidebar" aria-label={ui("Painel de Fernanda")}>
          <div className="admin-sidebar-brand">
            <svg
              className="admin-brand-logo"
              viewBox="7 7 50 50"
              role="img"
              aria-label={ui("Portfólio")}
            >
              <use href="/portfolio-monogram.svg#monogram" />
            </svg>
            <button
              ref={navigationToggle}
              className="admin-menu-toggle"
              type="button"
              aria-label={ui(navigationOpen ? "Fechar menu" : "Abrir menu")}
              aria-expanded={navigationOpen}
              aria-controls="admin-sidebar-menu"
              onClick={() => setNavigationOpen((open) => !open)}
            >
              {navigationOpen ? (
                <X aria-hidden="true" />
              ) : (
                <Menu aria-hidden="true" />
              )}
            </button>
          </div>
          <div
            id="admin-sidebar-menu"
            className="admin-sidebar-menu"
            data-open={navigationOpen}
          >
            <nav className="admin-tabs" aria-label={ui("Seções do portfólio")}>
              {portfolioSections.map(({ id }) => {
                const Icon = sectionIcons[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={
                      (parentSection || kind) === id ? "page" : undefined
                    }
                    disabled={busy}
                    onClick={() => selectSection(id)}
                  >
                    <span className="nav-icon">
                      <Icon aria-hidden="true" />
                    </span>
                    {ui(sections[id])}
                  </button>
                );
              })}
            </nav>
            <div className="admin-sidebar-bottom">
              <LocalizationSettings request={request} mutation={mutation} />
              <label className="admin-field">
                <span className="admin-language-label">
                  {ui("Idioma da interface")}
                </span>
                <span className="admin-language-select">
                  <select
                    value={interfaceLocale}
                    onChange={(event) => {
                      setInterfaceLocale(event.target.value);
                      closeNavigation();
                    }}
                  >
                    <option value="pt-BR">Português</option>
                    <option value="en-US">English</option>
                  </select>
                  <ChevronDown aria-hidden="true" />
                </span>
              </label>
              <div className="admin-actions">
                <Link href={publicHref} target="_blank">
                  {ui("Ver site")}
                  <ArrowUpRight aria-hidden="true" />
                </Link>
                <button
                  className="logout-button"
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    if (await leave())
                      run(async () => {
                        await mutation("/auth/logout", "POST", {});
                        setNavigationOpen(false);
                        setSelected(null);
                        setDraft(null);
                        setBaseline(null);
                        setSession(await request("/auth/session"));
                        setKind("inicio");
                      });
                  }}
                >
                  <LogOut aria-hidden="true" />
                  {ui("Sair")}
                </button>
              </div>
            </div>
          </div>
        </aside>
        <main ref={main} className="admin-main">
          <header
            className={`admin-header ${draft ? "admin-editor-header" : ""}`}
          >
            {draft && !isSite ? (
              <button type="button" disabled={busy} onClick={backToList}>
                <ArrowLeft aria-hidden="true" />
                {ui("Voltar")}
              </button>
            ) : (
              <div>
                <h1>{ui(sections[kind])}</h1>
                {sectionDescriptions[kind] && (
                  <p className="page-description">
                    {ui(sectionDescriptions[kind])}
                  </p>
                )}
              </div>
            )}
            {draft && (
              <div className="admin-savebar">
                <fieldset
                  className="admin-history"
                  aria-label={ui("Histórico do item")}
                >
                  <button
                    type="button"
                    disabled={busy || !undoCount}
                    aria-label={ui("Desfazer ({0})", { 0: undoCount })}
                    title={ui("Desfazer (Ctrl+Z / ⌘Z)")}
                    onClick={undo}
                  >
                    <Undo2 aria-hidden="true" />
                    <span className="history-count" aria-hidden="true">
                      {undoCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={busy || !redoCount}
                    aria-label={ui("Refazer ({0})", { 0: redoCount })}
                    title={ui("Refazer (Ctrl+Y / ⌘⇧Z)")}
                    onClick={redo}
                  >
                    <Redo2 aria-hidden="true" />
                    <span className="history-count" aria-hidden="true">
                      {redoCount}
                    </span>
                  </button>
                </fieldset>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPreviewOpen(true)}
                  aria-label={ui("Preview")}
                  title={ui("Preview")}
                >
                  <Eye aria-hidden="true" />
                </button>
                {(kind !== "projetos" || selected.id || projectStep === 2) && (
                  <button
                    className="primary"
                    type="submit"
                    form="admin-item-form"
                    disabled={busy || !dirty}
                    aria-label={ui("Salvar")}
                    title={ui("Salvar")}
                  >
                    <Save aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
            {!draft && !isSite && (
              <div className="admin-section-actions">
                {listSections[kind] && (
                  <button
                    type="button"
                    disabled={busy || loading}
                    onClick={() => selectSection(listSections[kind])}
                  >
                    <Pencil aria-hidden="true" /> {ui("Editar apresentação")}
                  </button>
                )}
                <button
                  ref={createButton}
                  className="primary"
                  type="button"
                  disabled={busy || loading}
                  onClick={() => edit(null)}
                >
                  <Plus aria-hidden="true" /> {createLabel}
                </button>
              </div>
            )}
          </header>
          {draft && (
            <section
              className="admin-content-language"
              aria-label={ui("Idioma do conteúdo")}
            >
              {[
                ["pt-BR", "Português"],
                ["en-US", "English"],
              ].map(([locale, label]) => (
                <button
                  key={locale}
                  type="button"
                  disabled={busy || (dirty && locale !== contentLocale)}
                  aria-pressed={contentLocale === locale}
                  onClick={() => switchContentLocale(locale)}
                >
                  {ui(label)}
                </button>
              ))}
              {dirty && (
                <span className="text-sm">
                  {ui("Salve antes de mudar o idioma.")}
                </span>
              )}
              <span>
                {ui("Idioma de origem: {0}", {
                  0: selected?.sourceLocale || contentLocale,
                })}
              </span>
              {selected?.review && (
                <div aria-live="polite" className="text-sm text-primary">
                  <p>
                    {ui("{0} trecho(s) exigem revisão antes de publicar.", {
                      0: selected.review.units.length,
                    })}
                  </p>
                  <button
                    type="button"
                    className="mt-2 underline"
                    disabled={busy || dirty}
                    onClick={() => setReviewOpen(true)}
                  >
                    {ui("Revisar traduções")}
                  </button>
                </div>
              )}
            </section>
          )}
          {messages}
          {!draft && isSite ? (
            loading ? (
              <p>{ui("Carregando…")}</p>
            ) : (
              <button
                type="button"
                onClick={() =>
                  run(async () =>
                    acceptContent(await request("/admin/i18n/site")),
                  )
                }
              >
                {ui("Tentar novamente")}
              </button>
            )
          ) : !draft ? (
            <>
              <section
                className="admin-overview"
                aria-label={ui("Resumo da seção")}
              >
                <div>
                  <span>{ui("Total de itens")}</span>
                  <strong>{formatCount(items.length)}</strong>
                </div>
                <div>
                  <span>
                    <i className="status-dot published" />
                    {ui("Públicos")}
                  </span>
                  <strong>{formatCount(publishedCount)}</strong>
                </div>
                <div>
                  <span>
                    <i className="status-dot" />
                    {ui("Privados")}
                  </span>
                  <strong>{formatCount(items.length - publishedCount)}</strong>
                </div>
              </section>
              <section className="admin-list" aria-label={ui("Itens")}>
                <div className="list-heading">
                  <label className="admin-search">
                    <Search aria-hidden="true" />
                    <input
                      type="search"
                      aria-label={ui("Buscar itens")}
                      placeholder={ui("Buscar por título…")}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                  <div className="list-tools">
                    <button
                      type="button"
                      aria-label={
                        statusFilter === "all"
                          ? ui("Filtrar itens")
                          : ui("Filtrar itens (filtro ativo)")
                      }
                      title={ui("Filtrar itens")}
                      aria-haspopup="dialog"
                      aria-controls="content-filter"
                      onClick={() => {
                        setPendingFilter(statusFilter);
                        filterDialog.current.showModal();
                      }}
                      className={
                        statusFilter !== "all" ? "filter-active" : undefined
                      }
                    >
                      <SlidersHorizontal aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <dialog
                  ref={filterDialog}
                  className="filter-dialog"
                  id="content-filter"
                  aria-labelledby="filter-title"
                >
                  <form
                    method="dialog"
                    onSubmit={() => setStatusFilter(pendingFilter)}
                  >
                    <div className="filter-dialog-heading">
                      <h2 id="filter-title">{ui("Filtrar itens")}</h2>
                      <button
                        type="button"
                        aria-label={ui("Fechar filtros")}
                        onClick={() => filterDialog.current.close()}
                      >
                        <X aria-hidden="true" />
                      </button>
                    </div>
                    <fieldset className="filter-options">
                      <legend>{ui("Visibilidade")}</legend>
                      {[
                        ["all", ui("Todos")],
                        ["publico", ui("Públicos")],
                        ["privado", ui("Privados")],
                      ].map(([value, label]) => (
                        <label key={value}>
                          <input
                            type="radio"
                            name="status"
                            value={value}
                            checked={pendingFilter === value}
                            onChange={() => setPendingFilter(value)}
                          />
                          {ui(label)}
                        </label>
                      ))}
                    </fieldset>
                    <div className="filter-dialog-actions">
                      <button
                        type="button"
                        onClick={() => setPendingFilter("all")}
                      >
                        {ui("Limpar")}
                      </button>
                      <button className="primary" type="submit">
                        {ui("Aplicar filtros")}
                      </button>
                    </div>
                  </form>
                </dialog>
                {loading ? (
                  <output
                    className="admin-loading"
                    aria-label={ui("Carregando itens")}
                  >
                    <div />
                    <div />
                    <div />
                  </output>
                ) : !visibleItems.length ? (
                  <div className="admin-empty">
                    <FolderOpen aria-hidden="true" />
                    <h2>
                      {search || statusFilter !== "all"
                        ? ui("Nenhum resultado")
                        : ui("Sua próxima história começa aqui")}
                    </h2>
                    <p>
                      {search || statusFilter !== "all"
                        ? ui("Tente outro título ou ajuste o filtro.")
                        : ui("Crie seu primeiro item e mostre o que você faz.")}
                    </p>
                    {(search || statusFilter !== "all") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setStatusFilter("all");
                        }}
                      >
                        {statusFilter === "all"
                          ? ui("Limpar busca")
                          : ui("Limpar filtros")}
                      </button>
                    )}
                  </div>
                ) : (
                  <SortableList
                    key={`${kind}-${search}-${statusFilter}`}
                    items={items}
                    getLabel={(row) => localizedDraft(row).titulo}
                    visibleIds={filteredItems.map((row) => row.id)}
                    search={search}
                    disabled={busy || loading}
                    onReorder={reorder}
                  >
                    {(row) => {
                      const Icon = sectionIcons[kind];
                      const item = localizedDraft(row);
                      const cover = projectCover(item);
                      return (
                        <>
                          <button
                            className="item-title"
                            type="button"
                            disabled={busy}
                            onClick={() => edit(row)}
                          >
                            <span className="item-cover" aria-hidden="true">
                              {cover.url ? (
                                // biome-ignore lint/performance/noImgElement: authenticated media preview.
                                <img src={cover.url} alt="" draggable={false} />
                              ) : (
                                <Icon />
                              )}
                            </span>
                            <span className="item-copy">
                              <strong>{item.titulo}</strong>
                              <span
                                className={`item-status ${row.visibilidade === "publico" ? "published" : ""}`}
                              >
                                <i className="status-dot" />
                                {row.visibilidade === "publico"
                                  ? ui("Público")
                                  : ui("Privado")}
                              </span>
                            </span>
                          </button>
                          <div className="item-actions">
                            <button
                              className="edit-item"
                              type="button"
                              aria-label={ui("Editar {0}", {
                                0: item.titulo,
                              })}
                              title={ui("Editar")}
                              disabled={busy}
                              onClick={() => edit(row)}
                            >
                              <Pencil aria-hidden="true" />
                            </button>
                            <button
                              className="delete-item"
                              type="button"
                              aria-label={ui("Deletar {0}", {
                                0: item.titulo,
                              })}
                              title={ui("Deletar")}
                              disabled={busy}
                              onClick={() => deleteItem(row)}
                            >
                              <Trash2 aria-hidden="true" />
                            </button>
                          </div>
                        </>
                      );
                    }}
                  </SortableList>
                )}
                <div className="list-footer">
                  {ui("{0} de {1} itens", {
                    0: visibleItems.length,
                    1: items.length,
                  })}
                </div>
              </section>
            </>
          ) : (
            <section className="admin-edit" aria-label={ui("Editor")}>
              <form
                id="admin-item-form"
                key={`${kind}-${selected?.id || "new"}-${contentLocale}`}
                noValidate={kind === "projetos"}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (busy) return;
                  if (kind === "projetos") {
                    const advancing = !selected.id && projectStep < 2;
                    if (
                      !validateProjectForm(
                        e.currentTarget,
                        draft,
                        setProjectStep,
                        (text) => setError(ui(text)),
                        advancing ? projectStep : undefined,
                        ui,
                      )
                    )
                      return;
                    if (advancing) {
                      breakGroup();
                      setProjectStep(projectStep + 1);
                      return;
                    }
                  }
                  if (dirty) run(save);
                }}
              >
                <fieldset disabled={busy}>
                  <div className="form-section">
                    {!isSite &&
                      kind !== "projetos" &&
                      field("titulo", ui("Título"), {
                        required: true,
                        maxLength: 160,
                      })}
                    {!isSite && kind !== "projetos" && (
                      <label className="admin-field" htmlFor="visibilidade">
                        <span>{ui("Visibilidade")}</span>
                        <select
                          id="visibilidade"
                          value={draft.visibilidade}
                          onChange={(e) =>
                            update("visibilidade", e.target.value)
                          }
                        >
                          <option value="publico">{ui("Público")}</option>
                          <option value="privado">{ui("Privado")}</option>
                        </select>
                      </label>
                    )}
                    {kind === "inicio" && (
                      <>
                        {field("introName", "Nome", { required: true })}
                        {field("introSurname", "Sobrenome")}
                        {rich("introDescription", "Texto de apresentação")}
                        {field("heroTitle", "Frase de destaque", {
                          required: true,
                        })}
                        {fileField("heroPortraitId", "Retrato de apresentação")}
                        {draft.heroPortraitId &&
                          field(
                            "heroPortraitAlt",
                            "Texto alternativo do retrato",
                          )}
                        {resumeFields()}
                      </>
                    )}
                    {kind === "sobre" && (
                      <>
                        {field("aboutTitle", "Título sobre mim", {
                          required: true,
                        })}
                        <div className="admin-about-cards">
                          {draft.aboutParagraphs.content?.map(
                            (block, index) => {
                              const id = block.attrs.i18nId;
                              const number = index + 1;
                              const label = ui("Frase do card {0}", {
                                0: number,
                              });
                              return (
                                <article
                                  key={id}
                                  className="admin-about-card"
                                  aria-label={ui("Card {0}", { 0: number })}
                                >
                                  <div className="field-grid">
                                    <div className="admin-field min-w-0">
                                      <span>{label}</span>
                                      <TextEditor
                                        value={{
                                          type: "doc",
                                          content: [block],
                                        }}
                                        onChange={(value, typing) =>
                                          updateAboutCard(id, value, typing)
                                        }
                                        label={label}
                                        phrase
                                        disabled={busy}
                                        pendingIds={
                                          selected.pendingUnits?.includes(
                                            `aboutParagraphs.content.@${id}`,
                                          )
                                            ? [id]
                                            : []
                                        }
                                      />
                                    </div>
                                    {fileField(
                                      `about-image-${id}`,
                                      ui("Imagem do card {0}", { 0: number }),
                                      {
                                        original:
                                          storyImages[storyScene(id, index)],
                                        assetId: Object.hasOwn(
                                          draft.aboutImages || {},
                                          id,
                                        )
                                          ? draft.aboutImages[id]
                                          : null,
                                        onChange: (assetId) =>
                                          changeDraft((old) => {
                                            const aboutImages = {
                                              ...old.aboutImages,
                                            };
                                            if (assetId)
                                              aboutImages[id] = assetId;
                                            else delete aboutImages[id];
                                            return { ...old, aboutImages };
                                          }),
                                      },
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    aria-label={ui("Remover card {0}", {
                                      0: number,
                                    })}
                                    onClick={() => removeAboutCard(id)}
                                  >
                                    <Trash2 aria-hidden="true" />{" "}
                                    {ui("Remover card")}
                                  </button>
                                </article>
                              );
                            },
                          )}
                          <button type="button" onClick={addAboutCard}>
                            <Plus aria-hidden="true" /> {ui("Adicionar card")}
                          </button>
                        </div>
                      </>
                    )}
                    {kind === "projetos-secao" && (
                      <>
                        {field("projectsTitle", "Título acessível da seção", {
                          required: true,
                        })}
                        {field("projectsIntro", "Texto de apresentação", {
                          required: true,
                          textarea: true,
                        })}
                      </>
                    )}
                    {kind === "experiencias-secao" &&
                      field("experienceIntro", "Texto de apresentação", {
                        required: true,
                        textarea: true,
                      })}
                    {kind === "premios-secao" &&
                      field("awardsIntro", "Texto de apresentação", {
                        required: true,
                        textarea: true,
                      })}
                    {kind === "competencias" && (
                      <>
                        {field("skillsTitle", "Título da seção", {
                          required: true,
                        })}
                        {skillGroups.map(([key, label, titleLabel]) => (
                          <div key={key} className="field-grid">
                            {field(`${key}Title`, titleLabel, {
                              required: true,
                            })}
                            {chips(key, label)}
                          </div>
                        ))}
                      </>
                    )}
                    {kind === "educacao" && (
                      <>
                        {field("educationTitle", "Título da seção", {
                          required: true,
                        })}
                        {field(
                          "educationCoursesTitle",
                          "Subtítulo de formação",
                          { required: true },
                        )}
                        {field("technicalCourse", "Curso técnico", {
                          required: true,
                        })}
                        {field(
                          "technicalSchool",
                          "Instituição do curso técnico",
                          { required: true },
                        )}
                        <div className="field-grid">
                          {field("technicalStart", "Início do curso técnico", {
                            type: "month",
                            required: true,
                            max: draft.technicalEnd,
                          })}
                          {field("technicalEnd", "Fim do curso técnico", {
                            type: "month",
                            required: true,
                            min: draft.technicalStart,
                          })}
                        </div>
                        {field("secondaryCourse", "Ensino médio", {
                          required: true,
                        })}
                        {field(
                          "secondarySchool",
                          "Instituição do ensino médio",
                          { required: true },
                        )}
                        {field(
                          "secondaryYear",
                          "Ano de conclusão do ensino médio",
                          { maxLength: 4, pattern: "[0-9]{4}", required: true },
                        )}
                        {field(
                          "educationLanguagesTitle",
                          "Subtítulo de idiomas",
                          { required: true },
                        )}
                        {chips("languages", "Idiomas")}
                        {fileField("educationPortraitId", "Foto da formação")}
                        {draft.educationPortraitId &&
                          field(
                            "educationPortraitAlt",
                            "Texto alternativo da foto",
                          )}
                      </>
                    )}
                    {kind === "contato" && (
                      <>
                        {field("contactTitle", "Título da seção", {
                          required: true,
                        })}
                        {field("contactDescription", "Texto de apresentação", {
                          required: true,
                          textarea: true,
                        })}
                        {field("contactEmail", "E-mail", {
                          type: "email",
                          maxLength: 254,
                          fallback: contactDefaults.email,
                        })}
                        {field(
                          "contactWhatsapp",
                          "WhatsApp com código do país",
                          {
                            type: "tel",
                            maxLength: 30,
                            fallback: contactDefaults.whatsapp,
                          },
                        )}
                        {field("contactLinkedin", "Link do LinkedIn", {
                          type: "url",
                          maxLength: 2048,
                          fallback: contactDefaults.linkedin,
                        })}
                        {field("githubUrl", "Link do GitHub", {
                          type: "url",
                          required: true,
                          maxLength: 2048,
                        })}
                        {resumeFields()}
                      </>
                    )}
                    {kind === "projetos" && (
                      <ProjectEditor
                        draft={draft}
                        step={projectStep}
                        setStep={setProjectStep}
                        selected={selected}
                        busy={busy}
                        dirty={dirty}
                        field={field}
                        rich={rich}
                        update={update}
                        changeDraft={changeDraft}
                        run={run}
                        mutation={mutation}
                        setNotice={setNotice}
                        setError={setError}
                        breakGroup={breakGroup}
                      />
                    )}
                    {kind === "experiencias" && (
                      <>
                        {field("categoria", ui("Categoria"))}
                        <ProjectDates
                          startLabel={ui("Início da experiência")}
                          endLabel={ui("Fim da experiência")}
                          allowPresent
                          value={draft}
                          disabled={busy}
                          onChange={(value) => changeDraft(() => value)}
                        />
                        {field("papel", ui("Meu papel"))}
                        {!draft.inicio &&
                          !draft.fim &&
                          field("periodo", ui("Período descritivo"))}
                        {fileField("imagemId", "Foto principal")}
                        {field("imagemAlt", ui("Texto alternativo"))}
                        {draft.imagemSecundariaId &&
                          fileField("imagemSecundariaId", "Segunda imagem", {
                            onChange: (assetId) =>
                              changeDraft((old) => ({
                                ...old,
                                imagemSecundariaId: assetId,
                                imagemDupla: Boolean(assetId),
                              })),
                          })}
                        {draft.imagemSecundariaId &&
                          field(
                            "imagemSecundariaAlt",
                            ui("Texto alternativo da segunda imagem"),
                          )}
                        {(draft.imagensAdicionais || []).map(
                          ({ assetId, alt }, index) => (
                            <div key={assetId}>
                              {fileField(
                                `experience-image-${assetId}`,
                                ui("Imagem adicional {0}", { 0: index + 1 }),
                                {
                                  assetId,
                                  image: true,
                                  onChange: (nextId) =>
                                    changeDraft((old) => {
                                      const images =
                                        old.imagensAdicionais || [];
                                      if (
                                        images.some(
                                          (image) => image.assetId === nextId,
                                        )
                                      )
                                        return old;
                                      return {
                                        ...old,
                                        imagensAdicionais: nextId
                                          ? images.map((image) =>
                                              image.assetId === assetId
                                                ? { ...image, assetId: nextId }
                                                : image,
                                            )
                                          : images.filter(
                                              (image) =>
                                                image.assetId !== assetId,
                                            ),
                                      };
                                    }),
                                },
                              )}
                              <label className="admin-field">
                                {ui(
                                  "Texto alternativo da imagem adicional {0}",
                                  { 0: index + 1 },
                                )}
                                <input
                                  value={alt || ""}
                                  maxLength={500}
                                  disabled={busy}
                                  onChange={(event) => {
                                    const value = event.target.value;
                                    changeDraft(
                                      (old) => ({
                                        ...old,
                                        imagensAdicionais:
                                          old.imagensAdicionais.map((image) =>
                                            image.assetId === assetId
                                              ? {
                                                  ...image,
                                                  alt: value || undefined,
                                                }
                                              : image,
                                          ),
                                      }),
                                      `experience-alt-${assetId}`,
                                    );
                                  }}
                                />
                              </label>
                            </div>
                          ),
                        )}
                        {fileField(
                          "experience-gallery-upload",
                          ui("Adicionar imagens à galeria"),
                          {
                            image: true,
                            multiple: true,
                            onChange: (assetId) =>
                              changeDraft((old) => {
                                const images = old.imagensAdicionais || [];
                                if (
                                  images.some(
                                    (image) => image.assetId === assetId,
                                  )
                                )
                                  return old;
                                return {
                                  ...old,
                                  imagensAdicionais: [...images, { assetId }],
                                };
                              }),
                          },
                        )}
                        {rich("descricao", ui("Descrição"))}
                        <ExperienceFields
                          id={selected?.id}
                          draft={draft}
                          initial={selected?.draftByLocale?.[contentLocale]}
                          changeDraft={changeDraft}
                          disabled={busy}
                        />
                      </>
                    )}
                    {kind === "premios" && (
                      <>
                        <div className="field-grid">
                          {field("ano", ui("Ano"), {
                            type: "number",
                            required: true,
                          })}
                          {field("categoria", ui("Categoria"))}
                        </div>
                        {field("instituicao", ui("Instituição"))}
                        {rich("descricao", ui("Descrição"))}
                        {fileField("credencialId", ui("Arquivo da credencial"))}
                        {!draft.credencialId &&
                          field(
                            "credencialUrl",
                            ui("Ou link externo da credencial"),
                            {
                              type: "url",
                              maxLength: 2048,
                            },
                          )}
                      </>
                    )}
                  </div>
                </fieldset>
                {busy && <output>{ui("Processando…")}</output>}
              </form>
            </section>
          )}
        </main>
      </div>
      {draft && (
        <DraftPreview
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          kind={kind}
          id={selected?.id}
          position={selected?.position}
          locale={contentLocale}
          contactDefaults={contactDefaults}
          draft={{
            ...normalize(projectPayload(draft)),
            imagemBg: imageColors[draft.imagemId],
          }}
        />
      )}
    </>
  );
}
