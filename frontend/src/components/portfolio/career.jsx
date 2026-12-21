import { ArrowUpRight, Download, Mail, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import defaults from "@/i18n/default-site.json";
import { formatMessage } from "@/i18n/format";
import { resumeUrl } from "@/lib/resume";
import EducationReveal from "./education-reveal";
import educationStyles from "./education-reveal.module.css";
import GraduationPortrait from "./graduation-portrait";
import HologramBackdrop from "./hologram-backdrop";
import { Container, Section, SectionHeading } from "./section";
import SkillsTitle from "./skills-title";
import styles from "./skills-title.module.css";
import TypewrittenText from "./typewritten-text";

const signatureLabelClass =
  "font-[family-name:var(--font-signature)] text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.2] font-normal text-white";

export function Skills({ locale, content = defaults[locale] }) {
  const ui = (text) => formatMessage(locale, text);
  const heading = content.skillsTitle;
  const groups = [
    { title: ui("Front-end"), skills: content.frontendSkills },
    { title: ui("Back-end"), skills: content.backendSkills },
    { title: ui("Banco de dados"), skills: content.databaseSkills },
    { title: ui("Ferramentas"), skills: content.otherSkills },
  ].filter(({ skills }) => skills.length > 0);
  return (
    <Section
      id="competencias"
      className="py-12 md:py-20"
      aria-labelledby="skills-title"
      bubbles={false}
    >
      <Container
        className={styles.section}
        style={{ "--title-length": Array.from(heading).length }}
      >
        <SectionHeading
          id="skills-title"
          title={<SkillsTitle>{heading}</SkillsTitle>}
        />
        {/* biome-ignore-start lint/a11y/noRedundantRoles lint/a11y/useSemanticElements: Explicit roles preserve table semantics when its elements display as blocks on mobile. */}
        <table
          aria-labelledby="skills-title"
          className="w-full table-fixed border bg-card text-left max-sm:block"
          role="table"
        >
          <tbody
            className="divide-y divide-border/70 max-sm:block"
            role="rowgroup"
          >
            {groups.map(({ title, skills }, index) => (
              <tr
                key={title}
                className="max-sm:block"
                role="row"
                style={{ "--row-index": index }}
              >
                <th
                  scope="row"
                  className={`px-4 py-4 align-middle max-sm:block max-sm:pb-2 sm:w-1/3 sm:px-6 md:w-1/4 ${signatureLabelClass}`}
                  role="rowheader"
                >
                  {title}
                </th>
                <td
                  className="px-4 py-4 align-middle max-sm:block max-sm:pt-0 sm:pr-6 sm:pl-0"
                  role="cell"
                >
                  <ul className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <li key={skill} className="min-w-0 max-w-full">
                        <Badge className="block max-w-full px-2.5 py-1 text-xs">
                          {skill}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* biome-ignore-end lint/a11y/noRedundantRoles lint/a11y/useSemanticElements: End of responsive table. */}
      </Container>
    </Section>
  );
}

function formatMonth(locale, month) {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

function EducationText({ text, offset = 0 }) {
  return (
    <TypewrittenText
      as="span"
      text={text}
      className={educationStyles.text}
      style={{ "--education-text-offset": offset }}
      letterInterval={18}
      inheritTypography
    />
  );
}

export function Education({ locale, content = defaults[locale] }) {
  const ui = (text) => formatMessage(locale, text);
  const technicalStart = formatMonth(locale, content.technicalStart);
  const technicalEnd = formatMonth(locale, content.technicalEnd);
  const endOffset = Array.from(technicalStart).length + 2;
  const courseOffset = endOffset + Array.from(technicalEnd).length;
  const technicalSchoolOffset =
    courseOffset + Array.from(content.technicalCourse).length;
  const secondarySchoolOffset = Array.from(content.secondaryCourse).length;
  const secondaryYearOffset =
    secondarySchoolOffset + Array.from(content.secondarySchool).length + 1;
  return (
    <Section
      id="educacao"
      className="pt-10 pb-14 sm:pb-20 md:pt-12 lg:pb-36"
      aria-labelledby="education-languages-title"
      bubbles={false}
    >
      <Container className="grid items-center gap-x-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-x-14">
        <SectionHeading
          id="education-languages-title"
          title={
            <TypewrittenText
              as="span"
              text={content.educationTitle}
              letterInterval={36}
              inheritTypography
              revealOnScroll
            />
          }
          className="mb-6 md:col-span-2 md:mb-8"
        />
        <EducationReveal className="grid min-w-0 gap-6 wrap-anywhere md:gap-8">
          <div>
            <h3
              data-education-reveal
              className={`mb-5 ${signatureLabelClass} ${educationStyles.item}`}
            >
              <EducationText text={ui("Formação")} />
            </h3>
            <div className="grid gap-5 rounded-sm border bg-card p-4 md:rounded-none md:border-0 md:bg-transparent md:p-0">
              <article
                data-education-reveal
                className={`${educationStyles.item} ${educationStyles.firstCourse}`}
              >
                <p className="mb-3 flex flex-wrap items-center gap-2 text-xs tracking-[.035em] text-primary tabular-nums">
                  <time dateTime={content.technicalStart}>
                    <EducationText text={technicalStart} />
                  </time>
                  <span aria-hidden="true">
                    <EducationText text="—" offset={endOffset - 1} />
                  </span>
                  <time dateTime={content.technicalEnd}>
                    <EducationText text={technicalEnd} offset={endOffset} />
                  </time>
                </p>
                <h4 className="font-serif text-[26px] leading-tight font-normal tracking-tight text-pretty md:text-[29px]">
                  <EducationText
                    text={content.technicalCourse}
                    offset={courseOffset}
                  />
                </h4>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  <EducationText
                    text={content.technicalSchool}
                    offset={technicalSchoolOffset}
                  />
                </p>
              </article>
              <article
                data-education-reveal
                className={`border-t pt-5 ${educationStyles.divider} ${educationStyles.secondCourse}`}
              >
                <div className={educationStyles.item}>
                  <h4 className="font-serif text-[26px] leading-tight tracking-tight md:text-[29px]">
                    <EducationText text={content.secondaryCourse} />
                  </h4>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    <EducationText
                      text={content.secondarySchool}
                      offset={secondarySchoolOffset}
                    />{" "}
                    <span aria-hidden="true">
                      <EducationText
                        text="·"
                        offset={secondaryYearOffset - 1}
                      />
                    </span>{" "}
                    <time dateTime={content.secondaryYear}>
                      <EducationText
                        text={content.secondaryYear}
                        offset={secondaryYearOffset}
                      />
                    </time>
                  </p>
                </div>
              </article>
            </div>
          </div>
          <div
            id="idiomas"
            data-education-reveal
            className={`scroll-mt-28 border-t pt-6 ${educationStyles.divider}`}
          >
            <h3
              className={`mb-5 ${signatureLabelClass} ${educationStyles.item}`}
            >
              <EducationText text={ui("Idiomas")} />
            </h3>
            <ul className={`flex flex-wrap gap-2 ${educationStyles.badges}`}>
              {content.languages.map((language, index) => (
                <li
                  key={language}
                  className="min-w-0 max-w-full"
                  style={{ "--badge-index": index }}
                >
                  <Badge className="block max-w-full px-2.5 py-1 text-xs">
                    <EducationText text={language} />
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </EducationReveal>
        {content.educationPortraitId ? (
          // biome-ignore lint/performance/noImgElement: Authenticated previews need the session on the media request.
          <img
            src={`/api/media/${content.educationPortraitId}`}
            alt={
              content.educationPortraitAlt ||
              `${content.introName} ${content.introSurname}`.trim()
            }
            className="mx-auto mt-8 w-full max-w-80 self-center object-contain md:mt-0 md:max-w-none"
          />
        ) : (
          <GraduationPortrait locale={locale} />
        )}
      </Container>
    </Section>
  );
}

export function Contact({
  locale,
  content = defaults[locale],
  contactDefaults = {},
}) {
  const ui = (text) => formatMessage(locale, text);
  const email = content.contactEmail ?? contactDefaults.email;
  const whatsapp = (
    content.contactWhatsapp ?? contactDefaults.whatsapp
  )?.replace(/[\s()+.-]/g, "");
  const linkedin = content.contactLinkedin ?? contactDefaults.linkedin;
  const curriculumUrl = resumeUrl(locale, content);
  const emailUrl =
    email && /^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(email)
      ? `mailto:${email}`
      : null;
  const whatsappUrl =
    whatsapp && /^[1-9]\d{7,14}$/.test(whatsapp)
      ? `https://wa.me/${whatsapp}`
      : null;
  const linkedinUrl =
    linkedin &&
    /^https:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/[^/\s?#]+\/?$/i.test(linkedin)
      ? linkedin
      : null;
  const links = [
    { href: emailUrl, label: ui("E-mail"), icon: Mail },
    { href: whatsappUrl, label: ui("WhatsApp"), icon: MessageCircle },
    { href: linkedinUrl, label: ui("LinkedIn"), arrow: true },
    { href: content.githubUrl, label: ui("GitHub"), arrow: true },
    {
      href: curriculumUrl,
      label: ui("Currículo em PDF"),
      icon: Download,
      download: true,
    },
  ];
  const primaryUrl = emailUrl || whatsappUrl || curriculumUrl;
  const titleLetterInterval = 36;
  const descriptionDelay =
    Array.from(content.contactTitle).length * titleLetterInterval + 120;

  return (
    <Section
      id="contato"
      className="portfolio-contact"
      aria-labelledby="contact-title"
      bubbles={false}
    >
      <HologramBackdrop />
      <Container>
        <TypewrittenText
          as="h2"
          id="contact-title"
          className="contact-title"
          text={content.contactTitle}
          letterInterval={titleLetterInterval}
          inheritTypography
          revealOnScroll
        />
        <TypewrittenText
          as="p"
          className="contact-description"
          text={content.contactDescription}
          style={{ "--write-start": `${descriptionDelay}ms` }}
          inheritTypography
          revealOnScroll
        />
        <div className="contact-actions flex flex-wrap gap-3">
          {links
            .filter(({ href }) => href)
            .map(({ href, label, icon: Icon, arrow, download }) => (
              <Button
                key={label}
                asChild
                variant={href === primaryUrl ? "default" : "outline"}
                className="h-auto min-h-11 min-w-0 max-w-full gap-2 rounded-full px-3 py-2 text-center whitespace-normal sm:px-4"
              >
                <a href={href} download={download}>
                  {Icon && <Icon aria-hidden="true" />}
                  {label}
                  {arrow && <ArrowUpRight aria-hidden="true" />}
                </a>
              </Button>
            ))}
        </div>
      </Container>
    </Section>
  );
}
