// Supabase Edge Function (Deno). Deploy with: supabase functions deploy telegram-reminders --no-verify-jwt
//
// Two callers, each proving itself with its own secret:
//   - Telegram (webhook): header x-telegram-bot-api-secret-token = TELEGRAM_WEBHOOK_SECRET.
//     "/start <code>" links the chat to the account that generated <code> in Settings.
//   - pg_cron (every 10 minutes): header x-cron-secret = CRON_SECRET. Sends the reminders that are due.
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
const TOKEN = env("TELEGRAM_BOT_TOKEN");
const APP_URL = env("APP_URL").replace(/\/$/, "");
/** A reminder is sent if its time passed less than this many minutes ago. */
const WINDOW_MIN = 20;

async function send(chatId: number, text: string, path = "/review") {
  const body: Record<string, unknown> = { chat_id: chatId, text };
  if (APP_URL.startsWith("https://")) {
    body.reply_markup = { inline_keyboard: [[{ text: "Открыть Kursora", url: `${APP_URL}${path}` }]] };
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
      await send(chat, "Привет! Открой Kursora → Settings → Telegram и нажми «Подключить Telegram», чтобы связать этот чат с аккаунтом.", "/settings");
      return new Response("ok");
    }
    const { data } = await db.from("reminders").update({ chat_id: chat, link_code: null, enabled: true }).eq("link_code", code).select("user_id");
    await send(chat, data?.length ? "Готово ✅ Напоминания подключены. Время можно поменять в Kursora → Settings." : "Эта ссылка устарела. Создай новую в Kursora → Settings → Telegram.", "/settings");
  } else if (msg.text.startsWith("/stop")) {
    await db.from("reminders").update({ enabled: false }).eq("chat_id", chat);
    await send(chat, "Напоминания выключены. Включить обратно можно в Kursora → Settings.", "/settings");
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

/** Same rule as the app: spiral repetitions are due at their time, day-long ones any time that day. */
async function counts(userId: string, tz: string) {
  const { data: rows } = await db.from("user_data").select("key,value").eq("user_id", userId).in("key", ["progress", "settings"]);
  const byKey = new Map((rows ?? []).map((r) => [r.key as string, r.value]));
  const progress = (byKey.get("progress") ?? {}) as Record<string, Prog>;
  const examDate = ((byKey.get("settings") as { profile?: { examDate?: string } } | undefined)?.profile?.examDate) ?? "";
  const now = new Date();
  const today = localNow(tz, now).date;
  let due = 0;
  let learnedToday = 0;
  for (const p of Object.values(progress)) {
    if (p.learnedAt && localNow(tz, new Date(p.learnedAt)).date === today) learnedToday++;
    if (!p.status || p.status === "new" || !p.nextReview) continue;
    const next = new Date(p.nextReview);
    if ((p.interval ?? 0) < 1 ? next <= now : localNow(tz, next).date <= today) due++;
  }
  // Whole days from today to the exam date, both read as calendar dates in the user's zone.
  const daysLeft = /^\d{4}-\d{2}-\d{2}$/.test(examDate) ? Math.round((Date.parse(examDate) - Date.parse(today)) / 86_400_000) : null;
  return { due, learnedToday, daysLeft };
}

const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};

function compose(slot: number, total: number, due: number, daysLeft: number | null) {
  const words = `${due} ${plural(due, "слово", "слова", "слов")}`;
  const lines: string[] = [];
  lines.push(slot === 0 ? "☀️ Доброе утро!" : slot === total - 1 && total > 1 ? "🌙 Последнее повторение дня." : "🔁 Пора повторить слова.");
  lines.push(due > 0 ? `Ждёт повторения: ${words}. Это займёт пару минут.` : "Повторять сейчас нечего 🎉 Выучи новые слова или потренируйся на слух.");
  if (slot === 0) {
    if (daysLeft !== null && daysLeft >= 0) lines.push(`⏳ До экзамена ${daysLeft} ${plural(daysLeft, "день", "дня", "дней")}.`);
    lines.push("Начни с новых слов (Learn), потом повтори их через 3–4 часа.");
  }
  if (slot === Math.floor(total / 2)) lines.push("📝 Заодно пройди тест или Listening drills, 10 минут.");
  return { text: lines.join("\n"), path: due > 0 ? "/review" : slot === Math.floor(total / 2) ? "/listening/training" : "/learn" };
}

async function onCron() {
  const { data: rows, error } = await db.from("reminders").select("*").eq("enabled", true).not("chat_id", "is", null);
  if (error) return new Response(error.message, { status: 500 });
  let sent = 0;
  for (const r of rows ?? []) {
    try {
      const times = ([...(r.times as string[])]).sort();
      const { date, minutes } = localNow(r.tz);
      const slot = times.findIndex((t) => {
        const [h, m] = t.split(":").map(Number);
        const start = h * 60 + m;
        return minutes >= start && minutes < start + WINDOW_MIN;
      });
      if (slot < 0 || r.last_slot === `${date} ${times[slot]}`) continue;
      const { due, daysLeft } = await counts(r.user_id, r.tz);
      const msg = compose(slot, times.length, due, daysLeft);
      if (await send(r.chat_id, msg.text, msg.path)) {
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
