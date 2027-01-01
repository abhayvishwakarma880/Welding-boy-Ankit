// Lightweight fuzzy search helper with typo tolerance & Hinglish/welding aliases

const SYNONYMS: Record<string, string[]> = {
  gate: ["get", "gait", "gat", "darwaza", "darwaja", "entrance", "main gate"],
  steel: ["stel", "steal", "steeel", "ss", "stainless", "ms"],
  iron: ["lohe", "loha", "irn", "mild steel", "ms"],
  grill: ["gril", "greel", "grills", "khidki", "window", "safety grill"],
  railing: ["raling", "relin", "reling", "railling", "stair", "staircase", "balcony", "terrace"],
  stair: ["sidi", "sidhi", "seedi", "staircase", "railing", "ghat"],
  shed: ["shade", "shad", "sheed", "tin", "tin shed", "roof", "canopy", "parking"],
  tin: ["teen", "shed", "shade", "sheet"],
  welding: ["weld", "weldng", "weldr", "welder", "fabricat"],
  fabrication: ["fabricat", "febrication", "fab", "structure", "metal"],
  door: ["darwaza", "darwaja", "entry", "security door"],
  window: ["khidki", "grill", "gril"],
  bed: ["palang", "bed frame", "furniture"],
  table: ["mej", "table frame", "furniture"],
  rack: ["storage", "almirah", "shelf"],
  repair: ["repairs", "repairing", "fix", "marammat", "maintenance"],
  blog: ["blogs", "article", "artical", "articals", "guide", "tips", "post"],
  article: ["artical", "articals", "blog", "blogs", "guide", "tips"],
  gallery: ["galery", "gallary", "photo", "photos", "image", "images", "pic"],
  service: ["services", "sarvice", "kaam", "work"],
  work: ["works", "project", "projects", "recent", "side work"],
};

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const levenshtein = (a: string, b: string): number => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) prev[j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }

  return prev[b.length];
};

const maxAllowedDistance = (wordLen: number) => {
  if (wordLen <= 2) return 0;
  if (wordLen <= 4) return 1;
  if (wordLen <= 7) return 2;
  return 3;
};

const expandQueryTokens = (tokens: string[]): string[][] =>
  tokens.map((token) => {
    const related = new Set<string>([token]);
    for (const [canonical, aliases] of Object.entries(SYNONYMS)) {
      const group = [canonical, ...aliases.map((a) => normalize(a))];
      const matchesGroup = group.some(
        (term) =>
          term === token ||
          (token.length >= 3 &&
            !term.includes(" ") &&
            levenshtein(token, term) <= Math.min(1, maxAllowedDistance(term.length)))
      );
      if (matchesGroup) {
        related.add(canonical);
        for (const alias of aliases) {
          if (!alias.includes(" ")) related.add(normalize(alias));
        }
      }
    }
    return Array.from(related).filter(Boolean);
  });

const tokenScore = (token: string, words: string[]): number => {
  let best = 0;
  const maxDist = maxAllowedDistance(token.length);

  for (const word of words) {
    if (word === token) return 1;
    if (word.startsWith(token) || (token.length >= 3 && word.includes(token))) {
      best = Math.max(best, 0.85);
      continue;
    }
    if (maxDist > 0 && Math.abs(word.length - token.length) <= maxDist) {
      const dist = levenshtein(token, word);
      if (dist <= maxDist) {
        const similarity = 1 - dist / Math.max(word.length, token.length);
        best = Math.max(best, similarity * 0.72);
      }
    }
  }
  return best;
};

export interface FuzzyFields {
  title: string;
  secondary?: string[];
  keywords?: string[];
}

export function scoreFuzzyMatch(rawQuery: string, fields: FuzzyFields): number {
  const query = normalize(rawQuery);
  if (!query) return 0;

  const title = normalize(fields.title || "");
  const secondary = normalize((fields.secondary || []).join(" "));
  const keywords = normalize((fields.keywords || []).join(" "));
  const combined = `${title} ${secondary} ${keywords}`.trim();

  if (!combined) return 0;

  let score = 0;
  if (title === query) score += 120;
  else if (title.startsWith(query)) score += 95;
  else if (title.includes(query)) score += 80;
  else if (combined.includes(query)) score += 55;

  const queryTokens = query.split(" ").filter(Boolean);
  const titleWords = title.split(" ").filter(Boolean);
  const allWords = combined.split(" ").filter(Boolean);

  if (queryTokens.length === 0) return score;

  const expandedGroups = expandQueryTokens(queryTokens);
  let matchedCount = 0;
  let totalTokenScore = 0;

  for (const group of expandedGroups) {
    let bestGroupTitle = 0;
    let bestGroupAll = 0;
    for (const candidate of group) {
      bestGroupTitle = Math.max(bestGroupTitle, tokenScore(candidate, titleWords));
      bestGroupAll = Math.max(bestGroupAll, tokenScore(candidate, allWords));
    }
    const best = Math.max(bestGroupTitle * 1.25, bestGroupAll);
    if (best >= 0.38) {
      matchedCount += 1;
      totalTokenScore += best;
    }
  }

  if (matchedCount === 0 && score === 0) return 0;

  // Prefer matches that satisfy more query tokens
  const coverage = matchedCount / queryTokens.length;
  score += totalTokenScore * 35 * (0.5 + coverage * 0.5);

  return score;
}

export function fuzzyFilter<T>(
  items: T[],
  rawQuery: string,
  getFields: (item: T) => FuzzyFields,
  limit = 6
): T[] {
  const query = normalize(rawQuery);
  if (!query) return [];

  return items
    .map((item) => ({ item, score: scoreFuzzyMatch(query, getFields(item)) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}
