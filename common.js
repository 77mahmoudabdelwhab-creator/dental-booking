"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const kd = n => n == null ? "" : `${Number(n).toFixed(3)} د.ك`;
const dateOf = s => new Date(s + "T12:00:00");
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const addDays = (s, n) => { const d = dateOf(s); d.setDate(d.getDate() + n); return iso(d); };
const fmtDay = (s, o = {weekday:"long", day:"numeric", month:"long"}) => dateOf(s).toLocaleDateString("ar-KW-u-nu-latn-ca-gregory", o);
const clock = t => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2,"0")} ${h < 12 ? "ص" : "م"}`; };
const digits = s => String(s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\s/g, "");
const configured = () => Boolean(window.CONFIG && CONFIG.url && CONFIG.key);

const ERRORS = {
  BAD_NAME: "اكتب الاسم (حرفين على الأقل).",
  BAD_PHONE: "رقم كويتي من 8 أرقام يبدأ بـ 4 أو 5 أو 6 أو 9.",
  SLOT_TAKEN: "هذا الموعد لم يعد متاحاً، اختر وقتاً آخر.",
  TOO_MANY: "عندك 3 مواعيد قادمة. تواصل مع العيادة.",
  BUSY: "الحجز مزدحم الآن، حاول بعد قليل."
};
const friendly = e => {
  const m = String(e && e.message || "");
  const k = Object.keys(ERRORS).find(k => m.includes(k));
  if (k) return ERRORS[k];
  if (m.includes("no_overlap")) return ERRORS.SLOT_TAKEN;
  return "تعذّر الاتصال. تأكد من الإنترنت وحاول مرة أخرى.";
};

async function request(path, {method = "GET", body, token, prefer} = {}) {
  const headers = {apikey: CONFIG.key};
  if (token) headers.Authorization = "Bearer " + token;
  else if (CONFIG.key.startsWith("eyJ")) headers.Authorization = "Bearer " + CONFIG.key;
  if (body) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(CONFIG.url.replace(/\/$/, "") + path, {method, headers, body: body && JSON.stringify(body)});
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) throw Object.assign(new Error(data && (data.message || data.error_description || data.msg) || r.status), {status: r.status});
  return data;
}
const rpc = (name, args, token) => request("/rest/v1/rpc/" + name, {method: "POST", body: args || {}, token});

// الأيام المتاحة للحجز حسب إعدادات العيادة
function openDays(info) {
  const s = info.settings, out = [];
  for (let i = 0; i <= s.booking_days; i++) {
    const d = addDays(info.today, i);
    if (!s.weekly_off.includes(dateOf(d).getDay()) && !info.days_off.includes(d)) out.push(d);
  }
  return out;
}
