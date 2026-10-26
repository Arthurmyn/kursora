"use client";

import { useSyncExternalStore } from "react";
import { Volume2 } from "lucide-react";
import { canSpeak, speak } from "@/lib/speech";
import { Button } from "@/components/ui/button";

export function SpeakButton({ text }: { text: string }) {
  const supported = useSyncExternalStore(() => () => {}, canSpeak, () => false);
  if (!supported) return null;
  return (
    <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); speak(text); }} aria-label={`Pronounce ${text}`}>
      <Volume2 className="size-4" />
    </Button>
  );
}
