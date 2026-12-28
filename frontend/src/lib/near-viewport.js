export function whenNearViewport(element, prepare) {
  if (typeof IntersectionObserver !== "function") return prepare();

  let cleanup;
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      cleanup = prepare();
    },
    { rootMargin: "600px 0px" },
  );
  observer.observe(element);
  return () => {
    observer.disconnect();
    cleanup?.();
  };
}
