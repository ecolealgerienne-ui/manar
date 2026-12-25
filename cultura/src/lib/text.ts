export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[œ]/g, "oe")
    .replace(/[æ]/g, "ae");
}

export function slugify(value: string): string {
  return normalize(value).replace(/[^\p{Letter}\p{Number}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 90);
}

/** Clé de cache d'une recherche : « Qui était Marie Curie ? » et « marie curie » se rejoignent. */
export function queryKey(query: string): string {
  const stripped = normalize(query)
    .replace(/[’']/g, " ")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim()
    .replace(/^(tout ce qu il faut savoir sur|qui etait|qui est|qu est ce que|qu est ce qu|explique moi|explique|parle moi de|c est quoi)\s+/, "")
    .replace(/^(l|le|la|les|un|une|des)\s+/, "");
  return stripped.slice(0, 200);
}

export function publisherOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function isHttpUrl(url: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}
