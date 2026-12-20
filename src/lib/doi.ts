// Copyright 2022-2026 Maastricht University Library
// SPDX-License-Identifier: Apache-2.0

export const MAX_DOIS = 50;

// What the page reader sends back from the tab.
export interface PageData {
  url: string;
  title: string;
  meta: string[]; // citation_doi, dc.identifier and similar meta tags
  jsonld: string[]; // schema.org JSON-LD blocks
  links: string[]; // hrefs that point to doi.org
  text: string; // visible text
}

export interface FoundDoi {
  doi: string;
  // true if the page itself describes this DOI (a landing page)
  landing: boolean;
}

const DOI_IN_TEXT = /\b10\.\d{4,9}\/[^\s"'<>]+/g;
const DOI_ONLY = /^10\.\d{4,9}\/\S+$/;

// Normalise a DOI string: drop resolver prefixes and trailing punctuation.
export function cleanDoi(raw: string): string | null {
  let d = raw.trim();
  try {
    d = decodeURIComponent(d);
  } catch {
    // keep as is
  }
  d = d.replace(/^(?:https?:\/\/)?(?:dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
  // Trailing punctuation usually belongs to the sentence, not the DOI.
  // A closing bracket stays only if the DOI opened it, e.g. 10.1016/0021-9991(80)90090-4
  for (;;) {
    const last = d.slice(-1);
    if (last !== '' && '.,;:\'"]}>'.includes(last)) d = d.slice(0, -1);
    else if (last === ')' && count(d, '(') < count(d, ')')) d = d.slice(0, -1);
    else break;
  }
  return DOI_ONLY.test(d) ? d : null;
}

function count(s: string, ch: string): number {
  return s.split(ch).length - 1;
}

function matchAll(s: string): string[] {
  return s.match(DOI_IN_TEXT) ?? [];
}

// All DOIs on a page. Landing DOIs first, then the rest in page order.
export function findDois(page: PageData): FoundDoi[] {
  const landing = [
    ...page.meta.flatMap(matchAll),
    ...page.jsonld.flatMap(landingFromJsonLd),
    ...fromUrl(page.url),
  ];
  const others = [...page.links.flatMap(fromUrl), ...matchAll(page.text)];

  const seen = new Map<string, FoundDoi>();
  const add = (raw: string, isLanding: boolean) => {
    const doi = cleanDoi(raw);
    if (!doi) return;
    const key = doi.toLowerCase(); // DOIs are case insensitive
    if (!seen.has(key) && seen.size < MAX_DOIS) seen.set(key, { doi, landing: isLanding });
  };
  landing.forEach((d) => add(d, true));
  others.forEach((d) => add(d, false));
  return [...seen.values()];
}

// The top-level identifier of a schema.org JSON-LD block, if it is a DOI.
function landingFromJsonLd(block: string): string[] {
  let data: unknown;
  try {
    data = JSON.parse(block);
  } catch {
    return [];
  }
  const items = Array.isArray(data) ? data : [data];
  const out: string[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    for (const v of [o['@id'], o['identifier'], o['url'], o['sameAs']].flat()) {
      if (typeof v === 'string') out.push(...matchAll(v));
      else if (v && typeof v === 'object') {
        const value = (v as Record<string, unknown>)['value'] ?? (v as Record<string, unknown>)['@id'];
        if (typeof value === 'string') out.push(...matchAll(value));
      }
    }
  }
  return out;
}

// DOIs in a URL, e.g. doi.org/10.x/y or ?persistentId=doi:10.x/y&version=2
function fromUrl(url: string): string[] {
  let s = url;
  try {
    s = decodeURIComponent(url);
  } catch {
    // keep as is
  }
  return s.split(/[&#]/).flatMap(matchAll);
}
