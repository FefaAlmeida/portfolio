import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import defaults from "@/i18n/default-site.json";
import { formatMessage } from "@/i18n/format";
import { contactChannels } from "@/lib/contact";
import ContactEmail from "./contact-email";
import EducationReveal from "./education-reveal";
import educationStyles from "./education-reveal.module.css";
import GraduationPortrait from "./graduation-portrait";
import HologramBackdrop from "./hologram-backdrop";
import PortfolioLink, { ResumeLink } from "./portfolio-link";
import { Container, Section, SectionHeading } from "./section";
import SkillsTitle from "./skills-title";
import styles from "./skills-title.module.css";
import TypewrittenText from "./typewritten-text";

const signatureLabelClass =
  "font-[family-name:var(--font-signature)] text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.2] font-normal text-white";

export function Skills({ locale, content = defaults[locale] }) {
  const heading = content.skillsTitle;
  const groups = [
    "frontendSkills",
    "backendSkills",
    "databaseSkills",
    "otherSkills",
  ]
    .map((key) => ({
      key,
      title: content[`${key}Title`],
      skills: content[key],
    }))
    .filter(({ skills }) => skills.length > 0);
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
            {groups.map(({ key, title, skills }, index) => (
              <tr
                key={key}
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
  const title =
    locale === "pt-BR" && content.educationTitle === "Formação e idiomas"
      ? defaults[locale].educationTitle
      : content.educationTitle;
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
              text={title}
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
              <EducationText text={content.educationCoursesTitle} />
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
              <EducationText text={content.educationLanguagesTitle} />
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
            src={`${content.mediaBase || "/api/media"}/${content.educationPortraitId}`}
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

function GitHubIcon({ className }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="-0.25 -0.25 16.5 16.5"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={0.4}
      strokeLinejoin="round"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function WhatsAppIcon({ className }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="-0.25 -0.25 16.5 16.5"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={0.4}
      strokeLinejoin="round"
    >
      <path d="M13.601 2.326A7.854 7.854 0 0 0 7.99 0C3.62 0 .062 3.558.058 7.929c0 1.4.366 2.762 1.057 3.967L0 16l4.204-1.102a7.93 7.93 0 0 0 3.79.965h.004c4.371 0 7.93-3.558 7.934-7.933a7.898 7.898 0 0 0-2.331-5.604ZM7.99 14.521a6.57 6.57 0 0 1-3.356-.919l-.241-.144-2.494.653.666-2.428-.157-.25a6.56 6.56 0 0 1-1.008-3.5A6.6 6.6 0 0 1 7.994 1.34a6.55 6.55 0 0 1 4.662 1.93 6.55 6.55 0 0 1 1.93 4.662 6.6 6.6 0 0 1-6.596 6.59m3.619-4.941c-.197-.1-1.17-.578-1.35-.646-.181-.065-.313-.1-.445.1-.132.197-.51.646-.626.778-.115.133-.23.15-.427.05-.197-.1-.836-.309-1.593-.985-.59-.525-.987-1.176-1.103-1.372-.115-.197-.012-.305.087-.403.09-.09.197-.232.296-.348.1-.115.133-.197.197-.329.066-.132.033-.247-.016-.346-.05-.1-.445-1.073-.61-1.47-.16-.388-.323-.334-.445-.34l-.38-.008a.73.73 0 0 0-.526.248c-.181.197-.69.675-.69 1.649 0 .973.707 1.913.806 2.045.1.132 1.394 2.129 3.378 2.985.472.205.84.326 1.127.417.474.15.906.128 1.248.078.38-.058 1.17-.478 1.335-.94.165-.461.165-.856.115-.94-.049-.082-.18-.132-.378-.231Z" />
    </svg>
  );
}

export function Contact({
  locale,
  content = defaults[locale],
  contactDefaults = {},
}) {
  const ui = (text) => formatMessage(locale, text);
  const { email, emailUrl, whatsappUrl } = contactChannels(
    content,
    contactDefaults,
  );
  const linkedin = content.contactLinkedin ?? contactDefaults.linkedin;
  const linkedinUrl =
    linkedin &&
    /^https:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/[^/\s?#]+\/?$/i.test(linkedin)
      ? linkedin
      : null;
  const links = [
    {
      href: content.githubUrl,
      label: ui("GitHub"),
      icon: GitHubIcon,
      className: "font-bold",
    },
    {
      href: whatsappUrl,
      label: ui("WhatsApp"),
      icon: WhatsAppIcon,
      className: "font-bold",
    },
  ];
  const primaryUrl = emailUrl ? null : whatsappUrl;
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
        <div className="contact-actions flex flex-wrap items-center gap-3">
          {emailUrl && (
            <ContactEmail
              key={email}
              email={email}
              href={emailUrl}
              locale={locale}
            />
          )}
          {links.map((link) => (
            <PortfolioLink
              key={link.label}
              {...link}
              primary={link.href === primaryUrl}
            />
          ))}
          <ResumeLink
            locale={locale}
            content={content}
            primary={!emailUrl && !whatsappUrl}
          />
          <PortfolioLink
            href={linkedinUrl}
            label={ui("LinkedIn")}
            endIcon={ArrowUpRight}
          />
        </div>
      </Container>
    </Section>
  );
}
