import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMessage } from "@/i18n/format";
import { resumeUrl } from "@/lib/resume";

export default function PortfolioLink({
  href,
  label,
  icon: Icon,
  endIcon: EndIcon,
  download,
  primary,
  className = "",
}) {
  if (!href) return null;

  return (
    <Button
      asChild
      variant={primary ? "default" : "outline"}
      className={`portfolio-link h-auto min-h-11 min-w-0 max-w-full gap-2 rounded-full px-3 py-2 text-center wrap-anywhere whitespace-normal sm:px-4 ${className}`}
    >
      <a href={href} download={download}>
        {Icon && (
          <Icon aria-hidden="true" className="size-[18px]" strokeWidth={3} />
        )}
        {label}
        {EndIcon && <EndIcon aria-hidden="true" />}
      </a>
    </Button>
  );
}

export function ResumeLink({ locale, content, primary }) {
  return (
    <PortfolioLink
      href={resumeUrl(locale, content)}
      label={formatMessage(locale, "Currículo")}
      icon={Download}
      download
      primary={primary}
      className="font-bold"
    />
  );
}
