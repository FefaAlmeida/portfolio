"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { formatMessage } from "@/i18n/format";

export default function ContactEmail({ email, href, locale }) {
  const ui = (text) => formatMessage(locale, text);
  const [status, setStatus] = useState(null);
  const copyLabel = ui("Copiar e-mail");
  const copiedLabel = ui("E-mail copiado.");
  const Icon = status === "copied" ? Check : Copy;

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="contact-email flex w-[16.125rem] min-w-0 max-w-full flex-col">
      <div
        data-variant="outline"
        className="group/email relative flex min-h-11 flex-1 items-center gap-1 rounded-full border p-[3px]"
      >
        <a
          href={href}
          className="min-w-0 flex-1 rounded-sm px-3 py-2 text-sm font-bold wrap-anywhere transition-opacity duration-200 ease-out group-hover/email:opacity-40 group-has-[button:focus-visible]/email:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary motion-reduce:transition-none max-[30rem]:ps-2 max-[30rem]:pe-1 max-[30rem]:text-[0.8125rem]"
        >
          {email}
        </a>
        <button
          type="button"
          aria-label={copyLabel}
          onClick={copyEmail}
          className="group/copy grid size-9 shrink-0 cursor-pointer place-items-center rounded-r-full border-l border-primary/40 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-3 end-11 grid translate-y-1 place-items-center text-xs font-semibold text-white opacity-0 transition-[opacity,translate] duration-200 ease-out group-hover/email:translate-y-0 group-hover/email:opacity-100 group-focus-visible/copy:translate-y-0 group-focus-visible/copy:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none"
          >
            <span className="px-2 py-1 group-hover/email:pointer-events-auto group-focus-visible/copy:pointer-events-auto">
              {status === "copied" ? copiedLabel : copyLabel}
            </span>
          </span>
          <Icon aria-hidden="true" className="size-[18px]" strokeWidth={3} />
        </button>
      </div>
      <output
        className={
          status === "error" ? "mt-2 block text-sm text-primary" : "sr-only"
        }
      >
        {status === "copied" && copiedLabel}
        {status === "error" &&
          ui("Não foi possível copiar. Selecione o endereço.")}
      </output>
    </div>
  );
}
