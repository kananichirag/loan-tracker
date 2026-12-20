// Bank / lender logos (public/banks/<slug>.png). Logos are the banks' trademarks, shown only to
// identify the lender. Matching is on the free-text bank name the admin typed, so it accepts
// short forms ("SBI", "BoB", "Kotak") and full names. ORDER MATTERS: the first match wins, so
// names that contain other names come first ("State Bank of India" before "Bank of India",
// "South Indian Bank" before "Indian Bank", "Kotak Mahindra" before "Mahindra Finance").

type Bank = { slug: string; match: RegExp };

const BANKS: Bank[] = [
  { slug: "sbi", match: /\b(sbi|state bank)\b/ },
  { slug: "hdfc", match: /\bhdfc\b/ },
  { slug: "icici", match: /\bicici\b/ },
  { slug: "axis", match: /\baxis\b/ },
  { slug: "kotak", match: /\bkotak\b/ },
  { slug: "pnb", match: /\b(pnb|punjab national)\b/ },
  { slug: "psb", match: /\bpunjab (and )?sind\b/ },
  { slug: "bob", match: /\b(bob|baroda)\b/ },
  { slug: "canara", match: /\bcanara\b/ },
  { slug: "union", match: /\b(union bank|ubi)\b/ },
  { slug: "indusind", match: /\bindus ?ind\b/ },
  { slug: "yes", match: /\byes ?bank\b/ },
  { slug: "idfc", match: /\bidfc\b/ },
  { slug: "central", match: /\bcentral bank\b/ },
  { slug: "iob", match: /\b(iob|indian overseas)\b/ },
  { slug: "bom", match: /\b(bank of maharashtra|maha ?bank)\b/ },
  { slug: "boi", match: /\b(boi|bank of india)\b/ },
  { slug: "indian", match: /^indian bank\b|\ballahabad bank\b/ },
  { slug: "idbi", match: /\bidbi\b/ },
  { slug: "federal", match: /\bfederal bank\b/ },
  { slug: "bajaj", match: /\bbajaj\b/ },
  { slug: "tata", match: /\btata\b/ },
  { slug: "rbl", match: /\b(rbl|ratnakar)\b/ },
  { slug: "bandhan", match: /\bbandhan\b/ },
  { slug: "uco", match: /\buco\b/ },
  { slug: "scb", match: /\b(standard chartered|stanchart)\b/ },
  { slug: "hsbc", match: /\bhsbc\b/ },
  { slug: "citi", match: /\bciti ?(bank)?\b/ },
  { slug: "aditya", match: /\b(aditya birla|abfl)\b/ },
  { slug: "lichfl", match: /\blic\b/ },
  { slug: "muthoot", match: /\bmuthoot\b/ },
  { slug: "shriram", match: /\bshriram\b/ },
  { slug: "mahindra", match: /\bmahindra\b/ },
  { slug: "karnataka", match: /\bkarnataka bank\b/ },
  { slug: "cub", match: /\b(city union|cub)\b/ },
  { slug: "dcb", match: /\bdcb\b/ },
  { slug: "equitas", match: /\bequitas\b/ },
  { slug: "piramal", match: /\bpiramal\b/ },
  { slug: "chola", match: /\bchola(mandalam)?\b/ },
  { slug: "saraswat", match: /\bsaraswat\b/ },
];

function normalize(name: string) {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Logo path for a bank name, or null when we don't have one (show a monogram instead). */
export function bankLogo(name: string): string | null {
  const n = normalize(name);
  if (!n) return null;
  const hit = BANKS.find((b) => b.match.test(n));
  return hit ? `/banks/${hit.slug}.png` : null;
}

/** Up to two letters for the fallback tile: "Karur Vysya Bank" → "KV", "AU Small Finance" → "AS". */
export function bankInitials(name: string): string {
  const words = normalize(name)
    .split(" ")
    .filter((w) => w && !["bank", "ltd", "limited", "the", "of", "and", "co", "finance"].includes(w));
  if (words.length === 0) return "B";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
