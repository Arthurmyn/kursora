// Supabase Edge Function (Deno). Deploy with: supabase functions deploy telegram-reminders --no-verify-jwt
//
// Two callers, each proving itself with its own secret:
//   - Telegram (webhook): header x-telegram-bot-api-secret-token = TELEGRAM_WEBHOOK_SECRET.
//     "/start <code>" links the chat to the account that generated <code> in Settings (telegram_link_code,
//     valid for 30 minutes). The browser can never write chat_id itself.
//   - pg_cron (every 5 minutes): header x-cron-secret = CRON_SECRET. Sends the reminders that are due.
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
const TOKEN = env("TELEGRAM_BOT_TOKEN");
const APP_URL = env("APP_URL").replace(/\/$/, "");
/** A reminder is sent if its time passed less than this many minutes ago. */
const WINDOW_MIN = 20;

type Btn = [label: string, path: string];

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function send(chatId: number, text: string, buttons: string | Btn[] = "/app/review") {
  const body: Record<string, unknown> = { chat_id: chatId, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } };
  const rows: Btn[] = typeof buttons === "string" ? [["Открыть Kursora", buttons]] : buttons;
  if (APP_URL.startsWith("https://") && rows.length) {
    body.reply_markup = { inline_keyboard: rows.map(([label, path]) => [{ text: label, url: `${APP_URL}${path}` }]) };
  }
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) console.error("sendMessage failed", res.status, await res.text());
  return res.ok;
}

async function onTelegram(update: { message?: { text?: string; chat: { id: number } } }) {
  const msg = update.message;
  if (!msg?.text) return new Response("ok");
  const chat = msg.chat.id;
  const start = msg.text.match(/^\/start(?:\s+(\S+))?/);
  if (start) {
    const code = start[1];
    if (!code) {
      await send(chat, "Привет! Открой Kursora → Settings → Telegram и нажми «Подключить Telegram», чтобы связать этот чат с аккаунтом.", "/app/settings");
      return new Response("ok");
    }
    const { data } = await db.from("reminders")
      .update({ chat_id: chat, link_code: null, link_expires_at: null, enabled: true })
      .eq("link_code", code).gt("link_expires_at", new Date().toISOString())
      .select("user_id");
    await send(chat, data?.length ? "Готово ✅ Напоминания подключены. Время можно поменять в Kursora → Settings." : "Эта ссылка устарела. Создай новую в Kursora → Settings → Telegram.", "/app/settings");
  } else if (msg.text.startsWith("/stop")) {
    await db.from("reminders").update({ enabled: false }).eq("chat_id", chat);
    await send(chat, "Напоминания выключены. Включить обратно можно в Kursora → Settings.", "/app/settings");
  }
  return new Response("ok");
}

/** Local date (YYYY-MM-DD) and minutes since midnight in a time zone. */
function localNow(tz: string, at = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(at).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

interface Prog { status?: string; nextReview?: string; interval?: number; learnedAt?: string }
interface Item { id: string; term: string; translation?: string }

const LIST_MAX = 10;

/** Same rule as the app: spiral repetitions are due at their time, day-long ones any time that day. */
async function counts(userId: string, tz: string) {
  const { data: rows } = await db.from("user_data").select("key,value").eq("user_id", userId).in("key", ["progress", "settings", "items"]);
  const byKey = new Map((rows ?? []).map((r) => [r.key as string, r.value]));
  const progress = (byKey.get("progress") ?? {}) as Record<string, Prog>;
  const items = new Map(((byKey.get("items") ?? []) as Item[]).map((i) => [i.id, i]));
  const examDate = ((byKey.get("settings") as { profile?: { examDate?: string } } | undefined)?.profile?.examDate) ?? "";
  const now = new Date();
  const today = localNow(tz, now).date;
  const dueIds: { id: string; at: number }[] = [];
  for (const [id, p] of Object.entries(progress)) {
    if (!p.status || p.status === "new" || !p.nextReview) continue;
    const next = new Date(p.nextReview);
    if ((p.interval ?? 0) < 1 ? next <= now : localNow(tz, next).date <= today) dueIds.push({ id, at: next.getTime() });
  }
  // Longest overdue first.
  const words = dueIds.sort((a, b) => a.at - b.at).map((d) => items.get(d.id)).filter((i): i is Item => !!i);
  // Whole days from today to the exam date, both read as calendar dates in the user's zone.
  const daysLeft = /^\d{4}-\d{2}-\d{2}$/.test(examDate) ? Math.round((Date.parse(examDate) - Date.parse(today)) / 86_400_000) : null;
  return { due: dueIds.length, words, daysLeft, dayNumber: Math.floor(Date.parse(today) / 86_400_000) };
}

const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};

type Part = "morning" | "day" | "evening" | "night";
/** The part of the day comes from the reminder's own time, not from its place in the list. */
const partOf = (time: string): Part => {
  const h = Number(time.split(":")[0]);
  return h >= 5 && h < 12 ? "morning" : h >= 12 && h < 18 ? "day" : h >= 18 && h < 23 ? "evening" : "night";
};

const PRACTICE: { text: string; path: string; button: string }[] = [
  { text: "🎧 Сделай Listening drills: цифры, имена по буквам, даты (10 минут).", path: "/app/listening/training", button: "Listening drills" },
  { text: "🎧 Пройди одну часть Listening на время.", path: "/app/listening", button: "Listening" },
  { text: "📖 Reading: один пассаж на время, потом разбери ошибки.", path: "/app/reading", button: "Reading" },
  { text: "✍️ Writing: напиши Task 2 или хотя бы план эссе.", path: "/app/writing", button: "Writing" },
  { text: "🗣 Speaking: запиши ответ на Part 2 и послушай себя.", path: "/app/speaking", button: "Speaking" },
  { text: "📝 Мини-мок: проверь, где проседаешь.", path: "/app/mock", button: "Mock test" },
];

function compose(o: { part: Part; first: boolean; seed: number; due: number; words: Item[]; daysLeft: number | null }) {
  const { part, first, seed, due, words, daysLeft } = o;
  const lines: string[] = [];
  lines.push(
    part === "morning" ? "☀️ Доброе утро!" : part === "day" ? "🔁 Пора повторить слова." : part === "evening" ? "🌆 Добрый вечер! Время повторить слова." : "🌙 Поздно уже: повтори слова и ложись спать.",
  );
  const buttons: Btn[] = [];
  if (due > 0) {
    lines.push(`Ждёт повторения: ${due} ${plural(due, "слово", "слова", "слов")}. Вспомни перевод, потом нажми на скрытый текст:`);
    lines.push("");
    for (const w of words.slice(0, LIST_MAX)) {
      lines.push(`• <b>${esc(w.term)}</b>${w.translation ? ` — <tg-spoiler>${esc(w.translation)}</tg-spoiler>` : ""}`);
    }
    if (due > LIST_MAX) lines.push(`…и ещё ${due - LIST_MAX}`);
    buttons.push(["Повторить в приложении", "/app/review"]);
  } else {
    lines.push("Повторять сейчас нечего 🎉 Выучи новые слова.");
    buttons.push(["Выучить новые слова", "/app/learn"]);
  }
  if (first && daysLeft !== null && daysLeft >= 0) lines.push("", `⏳ До экзамена ${daysLeft} ${plural(daysLeft, "день", "дня", "дней")}.`);
  if (part === "morning") lines.push("", "Начни с новых слов (Learn), потом повтори их через 3–4 часа.");
  if (part === "day" || part === "evening") {
    const t = PRACTICE[seed % PRACTICE.length];
    lines.push("", t.text);
    buttons.push([t.button, t.path]);
  }
  return { text: lines.join("\n"), buttons };
}

async function onCron() {
  const { data: rows, error } = await db.from("reminders").select("*").eq("enabled", true).not("chat_id", "is", null);
  if (error) return new Response(error.message, { status: 500 });
  // Reminders are part of the paid platform: only accounts with access that has not ended get them.
  const { data: active, error: accErr } = await db.from("accounts").select("user_id").or(`access_until.gt.${new Date().toISOString()},is_admin.eq.true`);
  if (accErr) return new Response(accErr.message, { status: 500 });
  const allowed = new Set((active ?? []).map((a) => a.user_id as string));
  let sent = 0;
  for (const r of (rows ?? []).filter((x) => allowed.has(x.user_id))) {
    try {
      const times = ([...(r.times as string[])]).sort();
      const { date, minutes } = localNow(r.tz);
      const slot = times.findIndex((t) => {
        const [h, m] = t.split(":").map(Number);
        const start = h * 60 + m;
        return minutes >= start && minutes < start + WINDOW_MIN;
      });
      if (slot < 0 || r.last_slot === `${date} ${times[slot]}`) continue;
      const { due, words, daysLeft, dayNumber } = await counts(r.user_id, r.tz);
      const part = partOf(times[slot]);
      // The countdown goes in the first message of the day: the morning one, or the earliest if there is no morning time.
      const first = part === "morning" || (slot === 0 && !times.some((t) => partOf(t) === "morning"));
      const msg = compose({ part, first, seed: dayNumber + slot, due, words, daysLeft });
      if (await send(r.chat_id, msg.text, msg.buttons)) {
        await db.from("reminders").update({ last_slot: `${date} ${times[slot]}` }).eq("user_id", r.user_id);
        sent++;
      }
    } catch (e) {
      console.error("reminder failed", r.user_id, e);
    }
  }
  return new Response(JSON.stringify({ sent }), { headers: { "content-type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const hook = env("TELEGRAM_WEBHOOK_SECRET");
  const cron = env("CRON_SECRET");
  if (hook && req.headers.get("x-telegram-bot-api-secret-token") === hook) return onTelegram(await req.json());
  if (cron && req.headers.get("x-cron-secret") === cron) return onCron();
  return new Response("forbidden", { status: 403 });
});
