"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/fields";
import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";

export function PasswordInput({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const t = useT().auth;
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className={cn(className, "pr-12!")} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-[10px] text-subtle hover:text-fg"
        aria-label={show ? t.hidePassword : t.showPassword}
        aria-pressed={show}
      >
        {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
      </button>
    </div>
  );
}

/** Only paths inside the platform are followed after sign-in, so a crafted link cannot send people elsewhere. */
export const safeNext = (next: string | null) => (next && /^\/app(\/|$|\?)/.test(next) && !next.startsWith("//") ? next : "/app");
