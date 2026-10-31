"use client";

import { useMemo, useState } from "react";
import { buildDailyItems, parseQuickLines } from "@/lib/quick-add";
import { actions, useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { toast } from "@/components/ui/toast";

export function DailyAddDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Add today's words" description="One entry per line. New words go straight into Learn.">
      {open && <DailyAdd onClose={onClose} />}
    </Dialog>
  );
}

function DailyAdd({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [text, setText] = useState("");
  const [topic, setTopic] = useState("My words");
  const parsed = useMemo(() => parseQuickLines(text), [text]);
  const built = useMemo(() => buildDailyItems(parsed.lines, app.items, topic), [parsed.lines, app.items, topic]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!built.items.length) return;
    if (topic.trim()) actions.addTopic(topic);
    actions.addItems(built.items, "daily list");
    toast(`${built.items.length} ${built.items.length === 1 ? "word" : "words"} added. Find them in Learn → My words.`);
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4 pb-1">
      <Field label="Words" htmlFor="da-text" hint={<>Format: <span className="font-mono">mitigate - смягчать</span>. Add an example after a bar: <span className="font-mono">mitigate - смягчать | Trees mitigate heat.</span></>}>
        <Textarea id="da-text" rows={8} value={text} onChange={(e) => setText(e.target.value)} autoFocus placeholder={"mitigate - смягчать\nthrive - процветать | Small shops thrive here."} />
      </Field>
      <Field label="Topic" htmlFor="da-topic">
        <Input id="da-topic" value={topic} onChange={(e) => setTopic(e.target.value)} />
      </Field>
      {text.trim() && (
        <div role="status" className="space-y-1 text-[13px]">
          <p className="text-muted">
            Ready to add: <strong className="num text-fg">{built.items.length}</strong>
            {built.duplicates > 0 && <> · already in your library: <span className="num">{built.duplicates}</span></>}
          </p>
          {parsed.bad.length > 0 && (
            <p className="text-warn">Skipped, no separator found: {parsed.bad.map((b) => `“${b}”`).join(", ")}</p>
          )}
        </div>
      )}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={!built.items.length}>Add {built.items.length || ""} to library</Button>
      </div>
    </form>
  );
}
