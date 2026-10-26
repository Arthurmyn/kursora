import { splitHighlight } from "@/lib/highlight";

export function TermHighlight({ text, term }: { text: string; term: string }) {
  return (
    <>
      {splitHighlight(text, term).map((p, i) =>
        p.hit ? <mark key={i} className="hl">{p.text}</mark> : <span key={i}>{p.text}</span>,
      )}
    </>
  );
}
