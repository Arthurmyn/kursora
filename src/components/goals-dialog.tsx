"use client";

import { useState } from "react";
import { actions, useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/fields";
import { toast } from "@/components/ui/toast";

export function GoalsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Daily goals" description="Targets for each calendar day, in your local time.">
      {open && <GoalsForm onClose={onClose} />}
    </Dialog>
  );
}

function GoalsForm({ onClose }: { onClose: () => void }) {
  const { settings } = useApp();
  const [n, setN] = useState(String(settings.dailyNewGoal));
  const [r, setR] = useState(String(settings.dailyReviewGoal));
  const clamp = (v: string) => Math.min(500, Math.max(0, Math.round(Number(v) || 0)));
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        actions.updateSettings({ dailyNewGoal: clamp(n), dailyReviewGoal: clamp(r) });
        toast("Daily goals updated");
        onClose();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New words per day" htmlFor="g-new"><Input id="g-new" type="number" min={0} max={500} value={n} onChange={(e) => setN(e.target.value)} className="num" /></Field>
        <Field label="Reviews per day" htmlFor="g-rev"><Input id="g-rev" type="number" min={0} max={500} value={r} onChange={(e) => setR(e.target.value)} className="num" /></Field>
      </div>
      <div className="flex justify-end gap-2 pt-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary">Save goals</Button></div>
    </form>
  );
}
