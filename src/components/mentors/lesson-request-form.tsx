"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { Button, buttonClass } from "@/components/ui/button";
import { useLocale, useT } from "@/lib/i18n/client";
import { requestLesson, type LessonRequestResult } from "@/lib/cloud/lessons";
import { BAND_STEPS, type LessonFormat, type Mentor } from "@/lib/mentors";
import { SITE } from "@/lib/site";
import { formatScore } from "./mentor-bits";

const NAME_MAX = 100;
const MESSAGE_MAX = 2000;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Same rule as the database: digits with optional +, spaces, brackets and dashes; 7 to 15 digits.
const PHONE_RE = /^\+?[0-9 ()-]{7,24}$/;
const digits = (s: string) => s.replace(/\D/g, "").length;

type FieldName = "name" | "email" | "phone" | "target" | "message" | "consent";
type Status = "idle" | "sending" | Exclude<LessonRequestResult, "ok"> | "sent";

/** Lesson request for one teacher. Says it was sent only after the server stored it. */
export function LessonRequestForm({ mentor }: { mentor: Mentor }) {
  const all = useT();
  const t = all.mentors;
  const f = t.form;
  const locale = useLocale();
  const formats: (LessonFormat | "either")[] = mentor.formats.length > 1 ? [...mentor.formats, "either"] : mentor.formats;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [current, setCurrent] = useState("");
  const [target, setTarget] = useState("");
  const [format, setFormat] = useState<LessonFormat | "either">(formats[0]);
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [status, setStatus] = useState<Status>("idle");

  const validate = () => {
    const e: Partial<Record<FieldName, string>> = {};
    const n = name.trim();
    if (n.length < 2 || n.length > NAME_MAX) e.name = f.errors.name;
    if (!EMAIL_RE.test(email.trim()) || email.trim().length > 254) e.email = f.errors.email;
    if (!PHONE_RE.test(phone.trim()) || digits(phone) < 7 || digits(phone) > 15) e.phone = f.errors.phone;
    if (!target) e.target = f.errors.target;
    else if (current && Number(target) <= Number(current)) e.target = f.errors.targetBelow;
    if (message.length > MESSAGE_MAX) e.message = f.errors.message;
    if (!consent) e.consent = f.errors.consent;
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`lr-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setStatus("sending");
    const result = await requestLesson({
      mentor: mentor.slug,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      currentBand: current ? Number(current) : null,
      targetBand: Number(target),
      format,
      message: message.trim(),
      locale,
    });
    setStatus(result === "ok" ? "sent" : result);
  };

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col items-center rounded-[20px] border border-line bg-surface px-6 py-12 text-center">
        <CircleCheck className="size-10 text-success" aria-hidden="true" />
        <h2 className="mt-4 text-xl font-semibold">{f.success}</h2>
        <p className="mt-2 max-w-md text-sm text-muted">{f.successText}</p>
        <Link href="/mentors" className={buttonClass("secondary", "md", "mt-6")}>{f.backToMentors}</Link>
      </div>
    );
  }

  const failure =
    status === "unavailable" ? f.unavailable(SITE.contactEmail ? <a href={`mailto:${SITE.contactEmail}`} className="font-medium underline">{SITE.contactEmail}</a> : "email")
    : status === "rate_limited" ? f.rateLimited
    : status === "invalid" ? f.invalid
    : status === "error" ? f.failed
    : null;
  const err = (k: FieldName) => errors[k];

  return (
    <form noValidate onSubmit={submit} className="space-y-5 rounded-[20px] border border-line bg-surface p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={f.name} htmlFor="lr-name" error={err("name")}>
          <Input id="lr-name" autoComplete="name" maxLength={NAME_MAX} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!err("name")} />
        </Field>
        <Field label={f.teacher} htmlFor="lr-teacher">
          <Input id="lr-teacher" value={mentor.name} readOnly className="bg-surface-2!" />
        </Field>
        <Field label={f.email} htmlFor="lr-email" error={err("email")}>
          <Input id="lr-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!err("email")} />
        </Field>
        <Field label={f.phone} htmlFor="lr-phone" error={err("phone")}>
          <Input id="lr-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="+7 700 000 00 00" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!err("phone")} />
        </Field>
        <Field label={f.current} htmlFor="lr-current">
          <Select id="lr-current" value={current} onChange={(e) => setCurrent(e.target.value)}>
            <option value="">{f.currentNone}</option>
            {BAND_STEPS.slice(0, -1).map((b) => <option key={b} value={String(b)}>{formatScore(b)}</option>)}
          </Select>
        </Field>
        <Field label={f.target} htmlFor="lr-target" error={err("target")}>
          <Select id="lr-target" value={target} onChange={(e) => setTarget(e.target.value)} aria-invalid={!!err("target")}>
            <option value="">{f.choose}</option>
            {BAND_STEPS.slice(1).map((b) => <option key={b} value={String(b)}>{formatScore(b)}</option>)}
          </Select>
        </Field>
        <Field label={f.format} htmlFor="lr-format" className="sm:col-span-2">
          <Select id="lr-format" value={format} onChange={(e) => setFormat(e.target.value as LessonFormat | "either")}>
            {formats.map((x) => <option key={x} value={x}>{t.formats[x]}</option>)}
          </Select>
        </Field>
        <Field label={f.message} htmlFor="lr-message" error={err("message")} className="sm:col-span-2">
          <Textarea id="lr-message" rows={4} placeholder={f.messagePlaceholder} value={message} onChange={(e) => setMessage(e.target.value)} aria-invalid={!!err("message")} />
        </Field>
      </div>

      <div>
        <label className="flex items-start gap-2.5 text-sm">
          <input id="lr-consent" type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={!!err("consent")} />
          <span>{all.consent.privacy(<a href="/privacy" target="_blank" className="font-medium text-accent-ink underline">{all.consent.privacyLink}</a>)}</span>
        </label>
        {err("consent") && <p className="mt-1.5 text-[13px] text-danger">{err("consent")}</p>}
      </div>

      {failure && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{failure}</p>}

      <Button type="submit" variant="primary" size="lg" disabled={status === "sending"} className="w-full sm:w-auto">
        {status === "sending" && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
        {status === "sending" ? f.sending : f.submit}
      </Button>
    </form>
  );
}
