// Finds the web links in a note, so they can be opened with one tap.
// Only http and https: a note can't open anything else on the phone.

const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"'«»“”]+/gi;

export type FoundLink = { url: string; name: string };

export function linksIn(text: string): FoundLink[] {
  const found = new Map<string, FoundLink>();
  for (const [match] of text.matchAll(LINK)) {
    const clean = match.replace(/[.,;:!?)\]}،؛؟]+$/, '');
    const url = /^www\./i.test(clean) ? `https://${clean}` : clean;
    const name = url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0];
    if (name) found.set(url, { url, name });
  }
  return [...found.values()];
}
