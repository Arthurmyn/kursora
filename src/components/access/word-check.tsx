"use client";

import { useState } from "react";
import { ArrowRight, Check, Flame, X } from "lucide-react";
import { useT } from "@/lib/i18n/client";

// Original entries. IELTS is taken in English, so words and meanings stay in English in every language.
const WORDS = [
  { word: "mitigate", options: ["to make less severe", "to move to another country", "to copy exactly"], answer: 0 },
  { word: "ubiquitous", options: ["very expensive", "found everywhere", "hard to believe"], answer: 1 },
  { word: "feasible", options: ["possible to do", "easy to break", "full of joy"], answer: 0 },
  { word: "deteriorate", options: ["to decide firmly", "to travel often", "to become worse"], answer: 2 },
  { word: "allocate", options: ["to shout loudly", "to set aside for a purpose", "to find by accident"], answer: 1 },
  { word: "scrutinise", options: ["to examine carefully", "to praise openly", "to forget quickly"], answer: 0 },
];

/** A one-word quiz on the sign-in panel: a small taste of the trainer. Nothing is stored. */
export function WordCheck() {
  const t = useT().auth.quiz;
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const q = WORDS[index];
  const answered = picked !== null;

  const pick = (i: number) => {
    if (answered) return;
    setPicked(i);
    setStreak((s) => (i === q.answer ? s + 1 : 0));
  };
  const next = () => {
    setPicked(null);
    setIndex((i) => (i + 1) % WORDS.length);
  };

  return (
    <div className="rounded-3xl bg-white p-6 text-[#0f1013] shadow-[0_32px_70px_-30px_rgb(10_14_80/0.7)]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#6b7382]">{t.label}</p>
        <p className={`num flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors ${streak ? "bg-[#fff1e6] text-[#b45309]" : "bg-[#f1f3f8] text-[#6b7382]"}`}>
          <Flame className="size-3.5" aria-hidden="true" />{t.streak(streak)}
        </p>
      </div>

      <p key={q.word} lang="en" className="mt-4 animate-[auth-slide_0.4s_cubic-bezier(0.16,1,0.3,1)_both] text-[34px] font-semibold tracking-[-0.03em] motion-reduce:animate-none">{q.word}</p>
      <p className="mt-1 text-sm text-[#5b636e]">{t.question}</p>

      <ul className="mt-4 space-y-2">
        {q.options.map((option, i) => {
          const right = answered && i === q.answer;
          const wrong = answered && i === picked && i !== q.answer;
          return (
            <li key={option}>
              <button
                type="button"
                lang="en"
                aria-disabled={answered}
                aria-pressed={picked === i}
                onClick={() => pick(i)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border-[1.5px] px-4 py-3 text-left text-[14.5px] font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3745ff] ${
                  right ? "border-[#22a45d] bg-[#e8f7ee]" : wrong ? "border-[#e5484d] bg-[#fdecec]" : answered ? "border-[#e2e5ec] opacity-55" : "border-[#e2e5ec] hover:translate-x-1 hover:border-[#3745ff] hover:bg-[#ecf3ff]"
                }`}
              >
                {option}
                {right && <Check className="size-4 shrink-0 text-[#22a45d]" aria-hidden="true" />}
                {wrong && <X className="size-4 shrink-0 text-[#e5484d]" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex min-h-10 items-center justify-between gap-3">
        <p role="status" className="text-[13.5px] text-[#5b636e]">{answered ? (picked === q.answer ? t.correct : t.wrong) : ""}</p>
        {answered && (
          <button type="button" onClick={next} className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#3745ff] px-4 text-sm font-semibold text-white hover:bg-[#2a36e6]">
            {t.next}<ArrowRight className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
