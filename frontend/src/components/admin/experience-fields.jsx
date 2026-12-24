"use client";

import { useI18n } from "@/i18n/provider";
import {
  experienceImageSettings,
  hasDefaultExperienceLogo,
} from "@/lib/experience-media";

export default function ExperienceFields({
  id,
  draft,
  initial,
  changeDraft,
  disabled,
}) {
  const { ui } = useI18n();
  const item = { ...draft, id };
  const { adjustment, focus } = experienceImageSettings(item);
  const change = (key, value) =>
    changeDraft((old) => ({ ...old, [key]: value }));
  return (
    <>
      {hasDefaultExperienceLogo(item) && (
        <label className="admin-field">
          <span>{ui("Exibir o logo original do MatMov")}</span>
          <input
            type="checkbox"
            checked={draft.imagemLogoPadrao !== false}
            disabled={disabled}
            onChange={(event) =>
              change("imagemLogoPadrao", event.target.checked)
            }
          />
        </label>
      )}
      {draft.imagemSecundariaId && (
        <label className="admin-field">
          <span>{ui("Adicionar segunda imagem à galeria")}</span>
          <input
            type="checkbox"
            checked={Boolean(draft.imagemDupla)}
            disabled={disabled}
            onChange={(event) => change("imagemDupla", event.target.checked)}
          />
        </label>
      )}
      <label className="admin-field">
        <span>{ui("Padronizar tamanho das imagens (4:3 com recorte)")}</span>
        <input
          type="checkbox"
          checked={draft.imagensUniformes === true}
          disabled={disabled}
          onChange={(event) => change("imagensUniformes", event.target.checked)}
        />
      </label>
      {!draft.imagensUniformes && (
        <label className="admin-field">
          {ui("Enquadramento da imagem")}
          <select
            value={adjustment}
            disabled={disabled}
            onChange={(event) => {
              const value = event.target.value;
              changeDraft((old) => {
                const next = { ...old, imagemAjuste: value };
                if (id === "exp-01" && old.imagemFoco == null) {
                  if (value === "natural") next.imagemFoco = null;
                  if (
                    initial?.imagemFoco === undefined &&
                    value ===
                      experienceImageSettings({ ...initial, id }).adjustment
                  ) {
                    next.imagemAjuste = initial?.imagemAjuste;
                    delete next.imagemFoco;
                  }
                }
                return next;
              });
            }}
          >
            <option value="natural">
              {ui("Preservar proporção original")}
            </option>
            <option value="contain">
              {ui("Imagem inteira com margem (logos)")}
            </option>
            <option value="cover">{ui("Preencher com recorte")}</option>
          </select>
        </label>
      )}
      {!draft.imagensUniformes && adjustment === "cover" && (
        <label className="admin-field">
          <span>
            {ui("Posição vertical do recorte")} · {focus}%
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={focus}
            disabled={disabled}
            onChange={(event) =>
              changeDraft(
                (old) => ({
                  ...old,
                  imagemAjuste: "cover",
                  imagemFoco: event.target.valueAsNumber,
                }),
                "imagemFoco",
              )
            }
          />
        </label>
      )}
      <label className="admin-field">
        {ui("Legenda da imagem")}
        <input
          value={draft.imagemLegenda || ""}
          maxLength={500}
          disabled={disabled}
          onChange={(event) => change("imagemLegenda", event.target.value)}
        />
      </label>
      <p className="field-hint">
        {ui(
          "Use o negrito no texto para destacar números e informações em rosa no site.",
        )}
      </p>
      <div className="field-grid">
        {[
          ["siteUrl", ui("Site")],
          ["instagramUrl", ui("Instagram")],
        ].map(([key, label]) => (
          <label key={key} className="admin-field">
            {label}
            <input
              type="url"
              value={draft[key] || ""}
              maxLength={2048}
              disabled={disabled}
              onChange={(event) => change(key, event.target.value)}
            />
          </label>
        ))}
      </div>
      {(draft.siteUrl?.startsWith("https://example.com/") ||
        draft.instagramUrl === "https://www.instagram.com/") && (
        <p className="field-hint">
          {ui("Links provisórios: substitua pelos endereços do projeto.")}
        </p>
      )}
    </>
  );
}
