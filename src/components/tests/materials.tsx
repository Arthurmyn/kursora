import { Download, FileText } from "lucide-react";
import materials from "@/data/materials.json";

interface Material { title: string; kind: string; section: string; href: string; sizeMB: number }

/** Reference reading for a section: opened or downloaded as the original files. */
export function Materials({ section }: { section: "writing" | "reading" }) {
  const list = (materials as Material[]).filter((m) => m.section === section);
  if (!list.length) return null;
  return (
    <section aria-labelledby="mat-h" className="mt-12">
      <h2 id="mat-h" className="mb-4 text-xl font-semibold">Study materials</h2>
      <ul className="space-y-2.5">
        {list.map((m) => (
          <li key={m.href}>
            <a
              href={m.href}
              {...(m.kind === "PDF" ? { target: "_blank", rel: "noopener noreferrer" } : { download: true })}
              className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 transition-colors hover:bg-surface-2"
            >
              <span className="flex min-w-0 items-center gap-3"><FileText className="size-5 shrink-0 text-subtle" strokeWidth={1.75} /><span className="truncate text-sm font-medium">{m.title}</span></span>
              <span className="num flex shrink-0 items-center gap-2 text-xs text-subtle">{m.kind} · {m.sizeMB} MB <Download className="size-3.5" /></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
