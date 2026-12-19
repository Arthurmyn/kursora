import Image from "next/image";
import { BadgeCheck } from "lucide-react";
import type { Mentor } from "@/lib/mentors";
import { formatKzt } from "@/lib/site";
import type { Messages } from "@/lib/i18n/messages";

type T = Messages["mentors"];

/** The teacher's photo, or their initials until a photo is added. */
export function MentorAvatar({ mentor, size }: { mentor: Mentor; size: number }) {
  if (mentor.photo) {
    return <Image src={mentor.photo} alt={mentor.name} width={size} height={size} className="shrink-0 rounded-2xl object-cover" style={{ width: size, height: size }} />;
  }
  const initials = mentor.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-2xl bg-accent-soft font-semibold tracking-[-0.02em] text-accent-ink"
      style={{ width: size, height: size, fontSize: size * 0.34 }}
    >
      {initials}
    </span>
  );
}

/** "Verified" only when Kursora has checked the teacher. */
export function MentorStatus({ mentor, t }: { mentor: Mentor; t: T }) {
  if (!mentor.verified) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[12px] font-medium text-accent-ink">
      <BadgeCheck className="size-3.5" aria-hidden="true" />{t.verified}
    </span>
  );
}

export const formatScore = (n: number) => n.toFixed(1);

export const mentorPrice = (mentor: Mentor, t: T) =>
  mentor.pricePerLessonKzt === undefined ? t.priceOnRequest : t.perLesson(formatKzt(mentor.pricePerLessonKzt), mentor.lessonMinutes);

export function Tags({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li key={item} className="rounded-full border border-line px-2.5 py-0.5 text-[12.5px] text-muted">{item}</li>
      ))}
    </ul>
  );
}
