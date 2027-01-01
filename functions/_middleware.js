/**
 * Solarion schedule gate for Cloudflare Pages.
 * Times are evaluated in the America/New_York time zone.
 * This is a self-management schedule, not an authentication or security boundary.
 */
const TZ = "America/New_York";

function localParts(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric", month: "2-digit", day: "2-digit",
    weekday: "short", hour: "2-digit", minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);
  return Object.fromEntries(parts.map(p => [p.type, p.value]));
}

function inRange(day, start, end) {
  return day >= start && day <= end;
}

function isHoliday(day) {
  return [
    ["2026-09-07", "2026-09-07"],
    ["2026-09-28", "2026-10-02"],
    ["2026-11-23", "2026-11-27"],
    ["2026-12-21", "2027-01-01"],
    ["2027-01-04", "2027-01-04"],
    ["2027-01-18", "2027-01-18"],
    ["2027-02-12", "2027-02-12"],
    ["2027-02-15", "2027-02-16"],
    ["2027-04-05", "2027-04-09"]
  ].some(([start, end]) => inRange(day, start, end));
}

function isProfessionalDevelopment(day) {
  return [
    "2026-10-19",
    "2027-01-04",
    "2027-02-16",
    "2027-03-15"
  ].includes(day);
}

function restrictionFor(now) {
  const p = localParts(now);
  const day = `${p.year}-${p.month}-${p.day}`;
  const minute = Number(p.hour) * 60 + Number(p.minute);

  // Outside the listed school year, Solarion is available.
  if (day < "2026-08-06" || day > "2027-05-27") return null;

  // Holidays, professional-development days, and digital-learning days are available all day.
  if (isHoliday(day) || isProfessionalDevelopment(day) || ["2026-10-16", "2027-03-12"].includes(day)) return null;

  // Early-release days: unavailable from 9:00 AM until 1:30 PM.
  if (["2026-09-04", "2026-12-18", "2027-05-27"].includes(day)) {
    return minute >= 540 && minute < 810
      ? { title: "Solarion is taking a school-day break", detail: "It's an early-release day. Solarion will be available again at 1:30 PM Eastern." }
      : null;
  }

  // Regular school days, Monday through Friday: 9:00 AM–4:15 PM.
  const weekday = p.weekday;
  const isWeekday = ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(weekday);
  if (isWeekday && minute >= 540 && minute < 975) {
    return { title: "Solarion is taking a school-day break", detail: "Solarion is unavailable during the scheduled school-day hours (9:00 AM–4:15 PM Eastern). It will be available again at 4:15 PM." };
  }

  return null;
}

function blockedPage(info) {
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#080d18"><title>School-day break | Solarion</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 20% 0%,#346fb733,transparent 34rem),#080d18;color:#edf4ff;font:16px/1.6 system-ui,sans-serif}.panel{width:min(560px,100%);padding:32px;border:1px solid #30415e;border-radius:20px;background:#111b2f;box-shadow:0 24px 80px #0005}small{color:#69e3ef;font-weight:800;letter-spacing:.14em;text-transform:uppercase}h1{line-height:1.1;margin:12px 0}p{color:#aab8ce}.foot{font-size:.85rem;margin-top:24px}
</style></head><body><main class="panel"><small>Solarion · Scheduled break</small><h1>${info.title}</h1><p>${info.detail}</p><p class="foot">This schedule follows the Piney Grove Middle School 2026–2027 calendar and Eastern Time. School breaks, holidays, weekends, and professional-development days remain available.</p></main></body></html>`;
  return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=UTF-8", "cache-control": "no-store, no-cache, must-revalidate" } });
}

export async function onRequest(context) {
  const restriction = restrictionFor(new Date());
  if (restriction) return blockedPage(restriction);
  return context.next();
}
