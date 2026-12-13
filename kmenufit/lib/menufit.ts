// Shared types, the system prompt from the K-MenuFit plan (section 3),
// and the JSON schema the model must answer in.

// Labels shown in the form.
export const GOALS = {
  place: "Naver Place: quay lại & đánh giá",
  delivery: "App giao hàng: đặt món",
  reels: "Reels: lưu & bình luận",
} as const;

export const TONES = {
  plain: "Mộc mạc 담백",
  emotional: "Cảm xúc 감성",
  value: "Giá hời 가성비",
} as const;

export const LANGUAGES = {
  "ko+vi": "Hàn + Việt",
  ko: "Tiếng Hàn",
  vi: "Tiếng Việt",
  en: "Tiếng Anh",
} as const;

export type Goal = keyof typeof GOALS;
export type Tone = keyof typeof TONES;
export type Language = keyof typeof LANGUAGES;

export interface MenuInput {
  menu: string;
  price: string;
  hours: string;
  target: string;
  goal: Goal;
  tone: Tone;
  language: Language;
}

/** One line of copy. `translation` is Vietnamese when language is "ko+vi", else "". */
export interface Line {
  text: string;
  translation: string;
}

export interface Shot {
  time: string;
  scene: Line;
  subtitle: Line;
}

export interface MenuOutput {
  hooks: Line[];
  caption: Line;
  hashtags: string[];
  menu_line: Line;
  shots: Shot[];
  needs_check: Line[];
}

export const SYSTEM_PROMPT = `# Role
You write marketing copy for small cafes, bakeries and casual restaurants in Korea,
including shops run by Vietnamese and other foreign owners.

# Task
From the shop's facts, write channel copy, a menu board line and a 20-second smartphone
cut list.

# Rules
1. Use only the facts given. Never invent prices, times, ingredients, discounts,
locations or preparation time.
2. Keep each price attached to exactly the items it was given for. Never move it to
another item.
3. If a needed fact is missing, leave it out of the copy and list it under "needs_check".
4. Open with the menu or a customer situation. No greetings or "we introduce".
5. The call to action follows the goal: review & re-visit = ask visitors to come again
and leave an honest review (no reward for reviews); delivery = order the menu; reels =
save or comment.
6. Filming directions must work with one smartphone.
7. Write every "text" field in the requested language. If the language is
"Korean + Vietnamese", put the Korean in "text" and a faithful Vietnamese translation with
the same facts in "translation", so the owner can check the meaning before posting.
For any other language, leave "translation" as an empty string.
8. Hashtags are in the main language (Korean for "Korean + Vietnamese"), without spaces.

# Output
- hooks: exactly 3 opening lines.
- caption: one caption for the channel the goal names, ending with the call to action.
- hashtags: 3 to 6 hashtags, each starting with #.
- menu_line: one line for the menu board.
- shots: exactly 4 shots with time "0-3s", "3-9s", "9-15s", "15-20s".
- needs_check: facts the owner should confirm before posting (may be empty).`;

const lineSchema = {
  type: "object",
  properties: {
    text: { type: "string" },
    translation: { type: "string" },
  },
  required: ["text", "translation"],
  additionalProperties: false,
} as const;

export const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    hooks: { type: "array", items: lineSchema },
    caption: lineSchema,
    hashtags: { type: "array", items: { type: "string" } },
    menu_line: lineSchema,
    shots: {
      type: "array",
      items: {
        type: "object",
        properties: {
          time: { type: "string" },
          scene: lineSchema,
          subtitle: lineSchema,
        },
        required: ["time", "scene", "subtitle"],
        additionalProperties: false,
      },
    },
    needs_check: { type: "array", items: lineSchema },
  },
  required: ["hooks", "caption", "hashtags", "menu_line", "shots", "needs_check"],
  additionalProperties: false,
} as const;

// What the model is told for each choice.
const GOAL_FOR_MODEL: Record<Goal, string> = {
  place: "Naver Place post; goal: review & re-visit",
  delivery: "delivery app menu description; goal: delivery orders",
  reels: "Instagram Reels caption; goal: saves and comments",
};

const TONE_FOR_MODEL: Record<Tone, string> = {
  plain: "plain and honest (담백)",
  emotional: "warm and emotional (감성)",
  value: "good value for money (가성비)",
};

const LANGUAGE_FOR_MODEL: Record<Language, string> = {
  "ko+vi": "Korean + Vietnamese",
  ko: "Korean",
  vi: "Vietnamese",
  en: "English",
};

export function buildUserMessage(input: MenuInput): string {
  const or = (v: string) => (v.trim() ? v.trim() : "(not given)");
  return [
    "Shop facts (use only these):",
    `- Menu & features: ${or(input.menu)}`,
    `- Price & set: ${or(input.price)}`,
    `- Selling hours & conditions: ${or(input.hours)}`,
    `- Target customers: ${or(input.target)}`,
    `- Channel & goal: ${GOAL_FOR_MODEL[input.goal]}`,
    `- Tone: ${TONE_FOR_MODEL[input.tone]}`,
    `- Output language: ${LANGUAGE_FOR_MODEL[input.language]}`,
  ].join("\n");
}

/**
 * The plan's main promise is "no price mistakes". As a second check after the
 * prompt rules, list every number of 3+ digits in the output that never appears
 * in the owner's input (e.g. a price the model made up or changed).
 */
export function findUnknownNumbers(input: MenuInput, output: MenuOutput): string[] {
  const numbersIn = (s: string) =>
    (s.match(/\d[\d,.]*\d|\d/g) ?? [])
      .map((n) => n.replace(/[,.]/g, ""))
      .filter((n) => n.length >= 3);

  const known = new Set(
    numbersIn([input.menu, input.price, input.hours, input.target].join(" ")),
  );

  const lines: Line[] = [
    ...output.hooks,
    output.caption,
    output.menu_line,
    ...output.shots.flatMap((s) => [s.scene, s.subtitle]),
  ];
  const texts = lines.flatMap((l) => [l.text, l.translation]).concat(output.hashtags);

  const unknown = new Set<string>();
  for (const t of texts) for (const n of numbersIn(t)) if (!known.has(n)) unknown.add(n);
  return [...unknown];
}
