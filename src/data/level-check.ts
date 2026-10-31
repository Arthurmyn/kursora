export interface LevelQ { level: "B1" | "B2" | "C1" | "C2"; kind: "grammar" | "vocabulary"; text: string; options: string[]; answer: number }

/** 24 questions, six per CEFR level, from easy to hard. `text` uses ___ for the gap. */
export const LEVEL_QUESTIONS: LevelQ[] = [
  { level: "B1", kind: "grammar", text: "If I ___ more time, I would learn another language.", options: ["have", "had", "will have", "would have"], answer: 1 },
  { level: "B1", kind: "grammar", text: "She has lived in London ___ 2019.", options: ["for", "since", "during", "from"], answer: 1 },
  { level: "B1", kind: "grammar", text: "I'm not used to ___ up so early.", options: ["get", "getting", "got", "be get"], answer: 1 },
  { level: "B1", kind: "vocabulary", text: "I'd like to ___ a table for two at eight o'clock.", options: ["book", "take", "hold", "keep"], answer: 0 },
  { level: "B1", kind: "grammar", text: "He suggested ___ a taxi because it was raining.", options: ["to take", "taking", "take", "took"], answer: 1 },
  { level: "B1", kind: "grammar", text: "The film was so ___ that I fell asleep.", options: ["bored", "boring", "bore", "bores"], answer: 1 },

  { level: "B2", kind: "grammar", text: "By the time we arrived, the film ___.", options: ["had already started", "already started", "has already started", "was already starting"], answer: 0 },
  { level: "B2", kind: "vocabulary", text: "The new law is designed to ___ the problem of overcrowding.", options: ["tackle", "hold", "catch", "raise"], answer: 0 },
  { level: "B2", kind: "grammar", text: "I wish I ___ that email yesterday.", options: ["didn't send", "hadn't sent", "wouldn't send", "haven't sent"], answer: 1 },
  { level: "B2", kind: "vocabulary", text: "She is very ___ about her work and never misses a deadline.", options: ["conscientious", "conscious", "consciously", "conscience"], answer: 0 },
  { level: "B2", kind: "grammar", text: "Despite ___ hard, he failed the exam.", options: ["he studied", "studying", "of studying", "he was studying"], answer: 1 },
  { level: "B2", kind: "vocabulary", text: "Prices have ___ sharply over the last year.", options: ["risen", "raised", "arisen", "rised"], answer: 0 },

  { level: "C1", kind: "grammar", text: "Not only ___ the exam, but she also got the top mark.", options: ["did she pass", "she passed", "she did pass", "passed she"], answer: 0 },
  { level: "C1", kind: "vocabulary", text: "The report ___ the importance of early intervention.", options: ["underscores", "undertakes", "underlies", "undergoes"], answer: 0 },
  { level: "C1", kind: "grammar", text: "Hardly ___ the building when the alarm went off.", options: ["had we entered", "we had entered", "did we enter", "we entered"], answer: 0 },
  { level: "C1", kind: "vocabulary", text: "She gave a ___ account of the events, leaving nothing out.", options: ["comprehensive", "comprehensible", "compulsive", "complacent"], answer: 0 },
  { level: "C1", kind: "vocabulary", text: "The proposal was met with widespread ___ among staff.", options: ["scepticism", "sceptic", "sceptical", "sceptically"], answer: 0 },
  { level: "C1", kind: "grammar", text: "Were it not for your help, I ___ the deadline.", options: ["would have missed", "would miss", "had missed", "will have missed"], answer: 0 },

  { level: "C2", kind: "vocabulary", text: "The minister's remarks were deliberately ___, allowing several interpretations.", options: ["equivocal", "equitable", "equable", "equidistant"], answer: 0 },
  { level: "C2", kind: "vocabulary", text: "The company's rapid growth has been ___ by cheap credit.", options: ["underpinned", "undermined", "underlined", "undertaken"], answer: 0 },
  { level: "C2", kind: "grammar", text: "Scarcely had she sat down ___ the phone rang.", options: ["than", "when", "that", "as"], answer: 1 },
  { level: "C2", kind: "vocabulary", text: "The scandal ___ his reputation beyond repair.", options: ["tarnished", "tanned", "tempered", "tampered"], answer: 0 },
  { level: "C2", kind: "vocabulary", text: "Fame is ___; few people stay well known for long.", options: ["ephemeral", "ethereal", "enduring", "eminent"], answer: 0 },
  { level: "C2", kind: "grammar", text: "The two explanations are not mutually ___; both may be true.", options: ["exclusive", "exclusory", "excluding", "excluded"], answer: 0 },
];

const WEIGHT = { B1: 1, B2: 2, C1: 3, C2: 4 } as const;

export function scoreLevel(correctByIndex: boolean[]): { band: number; cefr: string; correct: number; total: number } {
  let got = 0;
  let max = 0;
  const per: Record<string, number> = { B1: 0, B2: 0, C1: 0, C2: 0 };
  LEVEL_QUESTIONS.forEach((q, i) => {
    max += WEIGHT[q.level];
    if (correctByIndex[i]) {
      got += WEIGHT[q.level];
      per[q.level]++;
    }
  });
  const f = got / max;
  // A level counts as reached when at least 4 of its 6 questions are right.
  const cefr = (["C2", "C1", "B2", "B1"] as const).find((l) => per[l] >= 4) ?? "A2–B1";
  const band = Math.min(8.5, Math.max(4, Math.round((3.5 + f * 5.5) * 2) / 2));
  return { band, cefr, correct: correctByIndex.filter(Boolean).length, total: LEVEL_QUESTIONS.length };
}
