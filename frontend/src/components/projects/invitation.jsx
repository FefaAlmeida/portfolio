import TypewrittenText from "@/components/portfolio/typewritten-text";

const invitation = /^(Confira|Explore)\b/i;

function markInvitation(part) {
  return invitation.test(part) ? <span data-projects-invitation="" /> : null;
}

export default function ProjectsInvitation({ title, intro, playing }) {
  return (
    <>
      {title && <h2 className="sr-only">{title}</h2>}
      <TypewrittenText
        as="p"
        data-projects-intro=""
        emphasis={
          /((?<=\n)(?:Confira|Explore)\b[^\n]*|tecnologia|ideias|porquê|technology|ideas|why)/i
        }
        decorateEmphasis={markInvitation}
        revealOnScroll={playing === undefined}
        trackCompletion
        playing={playing}
        text={intro}
      />
    </>
  );
}
