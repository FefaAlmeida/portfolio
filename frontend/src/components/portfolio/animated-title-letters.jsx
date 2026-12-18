export default function AnimatedTitleLetters({ text, curved = false }) {
  const normalized = text.normalize("NFC");
  const center = (Array.from(normalized).length - 1) / 2;

  let index = 0;
  return normalized
    .split(/(\s+)/u)
    .filter(Boolean)
    .map((word) => {
      const letters = Array.from(word);
      const start = index;
      index += letters.length;
      if (/^\s/u.test(word)) return word;

      return (
        <span key={start} className="hero-name-word" aria-hidden="true">
          {letters.map((letter, offset) => {
            const characterIndex = start + offset;
            const position = center ? (characterIndex - center) / center : 0;
            return (
              <span
                key={`${letter}-${characterIndex}`}
                className="hero-name-letter"
                style={
                  curved
                    ? {
                        "--letter-angle": `${-position * 29}deg`,
                        "--letter-rise": `${-(position ** 2) * 0.2}em`,
                        "--letter-depth": `${-position * 0.13}em`,
                      }
                    : { "--character-index": characterIndex }
                }
              >
                <span className="hero-name-face">{letter}</span>
              </span>
            );
          })}
        </span>
      );
    });
}
