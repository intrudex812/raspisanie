// KTMOPS Schedule Widget v2.0 (1-to-1 Android Sync)
const APP_HTML_RAW = "https://raw.githubusercontent.com/intrudex812/raspisanie/main/app.html";
const APP_BASE_URL = "https://intrudex812.github.io/raspisanie/";
const PRIMARY_JSON_URL = "https://raw.githubusercontent.com/intrudex812/raspisanie/main/schedule.json";
const FALLBACK_JSON_URL = "https://intrudex812.github.io/raspisanie/schedule.json";
const ANALYTICS_URL = "https://script.google.com/macros/s/AKfycbwm-eU-27KnDUXs-tPeJoiqORdKDkoUKLnUy29-OBiEPxqXOfV8-VwjF2S-b2cKYVVbHg/exec";

const THEMES = {
  OBSIDIAN:     {light:false,bg:"#0B0B0E",card:"#15151A",cardAlt:"#1E1E26",border:"#2B2B35",text:"#F5F5F7",sub:"#A1A1AA",muted:"#6B6B76",accent:"#FF5A1F",a1:"#FF5A1F",a2:"#6366F1",a3:"#EC4899",ok:"#22C55E",warn:"#F59E0B"},
  AMOLED:       {light:false,bg:"#000000",card:"#0A0A0D",cardAlt:"#14141A",border:"#22222B",text:"#FFFFFF",sub:"#A1A1B0",muted:"#5F5F6D",accent:"#38BDF8",a1:"#38BDF8",a2:"#818CF8",a3:"#0EA5E9",ok:"#22C55E",warn:"#FBBF24"},
  PAPER:        {light:true, bg:"#F4F2EC",card:"#FFFFFF",cardAlt:"#EAE7DF",border:"#DAD6CB",text:"#141416",sub:"#575762",muted:"#8A8A95",accent:"#2563EB",a1:"#60A5FA",a2:"#A78BFA",a3:"#34D399",ok:"#16A34A",warn:"#D97706"},
  WINTER_FROST: {light:true, bg:"#E8F3FC",card:"#F7FBFF",cardAlt:"#DCEBF8",border:"#BFD8EE",text:"#0F1E2E",sub:"#47627A",muted:"#7794AE",accent:"#0284C7",a1:"#38BDF8",a2:"#BAE6FD",a3:"#818CF8",ok:"#0D9488",warn:"#D97706"},
  NEW_YEAR:     {light:false,bg:"#07120E",card:"#0F2019",cardAlt:"#172F25",border:"#25483A",text:"#F4FBF7",sub:"#9BC2B1",muted:"#638978",accent:"#F59E0B",a1:"#10B981",a2:"#EF4444",a3:"#F59E0B",ok:"#34D399",warn:"#FBBF24"},
  CYBERPUNK:    {light:false,bg:"#090616",card:"#130E29",cardAlt:"#1D163C",border:"#332766",text:"#F4F2FF",sub:"#A59CD1",muted:"#6C6399",accent:"#22D3EE",a1:"#22D3EE",a2:"#E879F9",a3:"#6366F1",ok:"#2DD4BF",warn:"#F472B6"},
  SUNSET:       {light:false,bg:"#150910",card:"#22101B",cardAlt:"#301826",border:"#48253A",text:"#FFF2F5",sub:"#CFA2B1",muted:"#8D6272",accent:"#FB7185",a1:"#F97316",a2:"#EC4899",a3:"#A855F7",ok:"#34D399",warn:"#FBBF24"},
  SAKURA:       {light:false,bg:"#160D14",card:"#241521",cardAlt:"#311D2D",border:"#492B43",text:"#FFF0F7",sub:"#D6A7C2",muted:"#926881",accent:"#F472B6",a1:"#F472B6",a2:"#C084FC",a3:"#FB7185",ok:"#34D399",warn:"#FCD34D"},
  OCEAN:        {light:false,bg:"#06101B",card:"#0C1C2E",cardAlt:"#132A42",border:"#1E3E5F",text:"#ECF8FF",sub:"#8EB4D0",muted:"#577C99",accent:"#2DD4BF",a1:"#06B6D4",a2:"#3B82F6",a3:"#14B8A6",ok:"#2DD4BF",warn:"#FBBF24"},
  MATCHA:       {light:true, bg:"#EDF3EA",card:"#F9FCF7",cardAlt:"#DFEAD9",border:"#C5D6BC",text:"#182416",sub:"#4D6249",muted:"#7C9178",accent:"#15803D",a1:"#4ADE80",a2:"#A3E635",a3:"#2DD4BF",ok:"#16A34A",warn:"#D97706"},
  MATRIX:       {light:false,bg:"#030A04",card:"#08160A",cardAlt:"#0F2413",border:"#1B4323",text:"#D9FFE0",sub:"#73BD83",muted:"#3E774B",accent:"#22C55E",a1:"#22C55E",a2:"#10B981",a3:"#16A34A",ok:"#4ADE80",warn:"#FACC15"},
  ESPRESSO:     {light:false,bg:"#130E0A",card:"#1F1711",cardAlt:"#2B2018",border:"#403024",text:"#FAF2E8",sub:"#BDA995",muted:"#7D6B5B",accent:"#D97706",a1:"#D97706",a2:"#92400E",a3:"#F59E0B",ok:"#34D399",warn:"#FBBF24"}
};

const BELLS = [
  {p:1,h:1,s:"09:00",e:"09:40"},{p:1,h:2,s:"09:45",e:"10:25"},
  {p:2,h:1,s:"10:35",e:"11:15"},{p:2,h:2,s:"11:20",e:"12:00"},
  {p:3,h:1,s:"12:30",e:"13:10"},{p:3,h:2,s:"13:15",e:"13:55"},
  {p:4,h:1,s:"14:05",e:"14:45"},{p:4,h:2,s:"14:50",e:"15:30"},
  {p:5,h:0,s:"15:40",e:"17:00"},{p:6,h:0,s:"17:05",e:"18:25"},{p:7,h:0,s:"18:30",e:"19:50"}
];
const DAY_KEYS = ["sun","mon","tue","wed","thu","fri","sat"];
const DAY_NAMES = {sun:"ВОСКРЕСЕНЬЕ",mon:"ПОНЕДЕЛЬНИК",tue:"ВТОРНИК",wed:"СРЕДА",thu:"ЧЕТВЕРГ",fri:"ПЯТНИЦА",sat:"СУББОТА"};

const fm = FileManager.local();
const DIR = fm.joinPath(fm.documentsDirectory(), "ktmops_sync_v2");
if (!fm.fileExists(DIR)) fm.createDirectory(DIR, true);
const STATE_PATH = fm.joinPath(DIR, "state.json");
const SCHED_PATH = fm.joinPath(DIR, "schedule.json");
const HTML_PATH  = fm.joinPath(DIR, "app_cached.html");
const WID_BG_PATH = fm.joinPath(DIR, "widget_bg.txt");
const APP_BG_PATH = fm.joinPath(DIR, "app_bg.txt");

function defaultCfg() {
  const t = THEMES.NEW_YEAR;
  return {
    theme:"NEW_YEAR",accentHex:t.accent,appBgMode:"AURORA",widgetBgMode:"AURORA",
    auroraColor1:t.a1,auroraColor2:t.a2,auroraColor3:t.a3,
    auroraSpeed:100,auroraIntensity:72,gradientAngle:135,
    font:"SANS",fontScale:1.0,appFontScale:1.0,timerStyle:"RING",widgetDensity:"NORMAL",
    cornerRadiusDp:22,cardRadiusDp:20,cardAlpha:82,widgetBgAlpha:95,
    widgetPhotoDim:52,appPhotoDim:55,borderWidthDp:1,
    showBorder:true,showRooms:true,showNotes:true,showTeacherHint:true,showBellsCard:true,
    particleMode:"SNOW",particleCount:48,particleSpeed:95,particleSize:100,
    snowCapsApp:true,snowCapsWidget:true,garlandEnabled:false,animationsEnabled:true,
    groupTitle:"РУ-1 / ТЭ-1",jsonUrl:PRIMARY_JSON_URL,chatNick:"",adminKey:"",installId:"",lastPing:0
  };
}

function loadStore() {
  const store = { cfg: defaultCfg(), overrides: {}, teachers: {}, homework: {} };
  try {
    if (fm.fileExists(STATE_PATH)) {
      const parsed = JSON.parse(fm.readString(STATE_PATH));
      if (parsed.cfg) Object.assign(store.cfg, parsed.cfg);
      if (parsed.overrides) store.overrides = parsed.overrides;
      if (parsed.teachers) store.teachers = parsed.teachers;
      if (parsed.homework) store.homework = parsed.homework;
    }
  } catch (_) {}
  if (!store.cfg.installId) {
    store.cfg.installId = "ios_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    saveStore(store);
  }
  return store;
}

function saveStore(store, widgetBgData, appBgData) {
  try { fm.writeString(STATE_PATH, JSON.stringify(store)); } catch (_) {}
  if (typeof widgetBgData === "string") {
    try {
      if (widgetBgData) fm.writeString(WID_BG_PATH, widgetBgData);
      else if (fm.fileExists(WID_BG_PATH)) fm.remove(WID_BG_PATH);
    } catch (_) {}
  }
  if (typeof appBgData === "string") {
    try {
      if (appBgData) fm.writeString(APP_BG_PATH, appBgData);
      else if (fm.fileExists(APP_BG_PATH)) fm.remove(APP_BG_PATH);
    } catch (_) {}
  }
}

function readDataUrlImage(path) {
  try {
    if (!fm.fileExists(path)) return null;
    const raw = fm.readString(path);
    const b64 = raw.includes(",") ? raw.split(",")[1] : raw;
    if (!b64) return null;
    return Image.fromData(Data.fromBase64String(b64));
  } catch (_) { return null; }
}

function isDarkHex(hex) {
  const c = (hex || "#38BDF8").replace("#", "");
  const r = parseInt(c.slice(0, 2), 16) || 0, g = parseInt(c.slice(2, 4), 16) || 0, b = parseInt(c.slice(4, 6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) < 145;
}

function resolveFont(fontId, size, bold) {
  switch (fontId) {
    case "LIGHT":     return bold ? Font.mediumSystemFont(size) : Font.lightSystemFont(size);
    case "MONO":      return bold ? Font.boldMonospacedSystemFont(size) : Font.regularMonospacedSystemFont(size);
    case "SERIF":     return new Font(bold ? "Georgia-Bold" : "Georgia", size);
    case "CONDENSED": return new Font(bold ? "HelveticaNeue-CondensedBold" : "HelveticaNeue-CondensedBlack", size);
    case "CASUAL":    return new Font(bold ? "ChalkboardSE-Bold" : "ChalkboardSE-Regular", size);
    case "CURSIVE":   return new Font(bold ? "SnellRoundhand-Bold" : "SnellRoundhand", size);
    default:          return bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  }
}

function toMin(s) { const [h, m] = s.split(":").map(Number); return (h || 0) * 60 + (m || 0); }
function hasSubj(it) { const s = String(it?.subject || "").trim().toLowerCase(); return s !== "" && s !== "—" && s !== "-" && s !== "нет" && s !== "отмена"; }
function shortSubj(subj) {
  if (!subj || subj === "—") return "—";
  const s = String(subj).trim();
  const rules = [
    [/Основы безопасности и защиты Родины/i, "ОБЗР"], [/Основы проектной деятельности/i, "Проект. деят."],
    [/Физическая культура/i, "Физ-ра"], [/Родная литература/i, "Родн. лит-ра"],
    [/Русский язык/i, "Рус. яз."], [/Литература/i, "Лит-ра"], [/Информатика/i, "Информ."],
    [/Математика/i, "Матем."], [/Краеведение/i, "Краевед."], [/Обществознание/i, "Обществ."],
    [/География/i, "Географ."], [/Иностранный язык|Английский язык/i, "Англ. яз."]
  ];
  for (const [rx, rep] of rules) if (rx.test(s)) return rep;
  return s.length > 15 ? s.slice(0, 14) + "…" : s;
}
function shortNote(n) {
  if (!n) return "";
  const s = n.toLowerCase();
  if (s.includes("семестр")) return "сем"; if (s.includes("диф")) return "диф";
  if (s.includes("зач")) return "зач"; if (s.includes("экз")) return "экз";
  if (s.includes("контр")) return "к/р"; if (s.includes("дистант")) return "дист";
  if (s.includes("замен")) return "зам"; return n.slice(0, 4);
}
function cutStr(str, maxChars) {
  if (!str) return "";
  return str.length > maxChars ? str.slice(0, Math.max(1, maxChars - 1)).trimEnd() + "…" : str;
}

async function fetchSchedule(cfg) {
  let online = false, data = null;
  const urls = [cfg.jsonUrl, PRIMARY_JSON_URL, FALLBACK_JSON_URL].filter((u, i, a) => u && u.startsWith("http") && a.indexOf(u) === i);
  for (const u of urls) {
    try {
      const sep = u.includes("?") ? "&" : "?";
      const req = new Request(`${u}${sep}t=${Date.now()}`);
      req.timeoutInterval = 6;
      const j = await req.loadJSON();
      if (j && j.days) {
        data = j; online = true;
        try { fm.writeString(SCHED_PATH, JSON.stringify(j)); } catch (_) {}
        break;
      }
    } catch (_) {}
  }
  if (!data && fm.fileExists(SCHED_PATH)) {
    try { data = JSON.parse(fm.readString(SCHED_PATH)); } catch (_) {}
  }
  return { data: data || { period: "", days: {} }, online };
}

function getMergedDay(data, overrides, dayKey) {
  const base = (data.days && data.days[dayKey]) || [];
  const byNum = {};
  for (const it of base) byNum[it.num] = { ...it };
  if (overrides && overrides[dayKey]) {
    for (const [k, v] of Object.entries(overrides[dayKey])) byNum[Number(k)] = { ...v, num: Number(k) };
  }
  const maxAct = Object.values(byNum).filter(hasSubj).reduce((m, it) => Math.max(m, it.num), 4);
  const maxP = Math.max(4, Math.min(7, maxAct));
  const out = [];
  for (let p = 1; p <= maxP; p++) out.push(byNum[p] || { num: p, subject: "—", room: "", teacher: "", note: "" });
  return out;
}

function computeState(data, overrides, online) {
  const now = new Date();
  const dow = now.getDay();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const slotsFor = items => { const a = new Set(items.filter(hasSubj).map(i => i.num)); return BELLS.filter(b => a.has(b.p)); };
  const todayItems = getMergedDay(data, overrides, DAY_KEYS[dow]);
  const todaySlots = slotsFor(todayItems);

  let mode = "done", cur = null, nxt = null, prev = null;
  if (dow === 0 || !todaySlots.length) mode = "weekend";
  else {
    const fs = toMin(todaySlots[0].s), le = toMin(todaySlots[todaySlots.length - 1].e);
    if (nowMin < fs) { mode = "before"; nxt = todaySlots[0]; }
    else if (nowMin >= le) mode = "done";
    else {
      for (let i = 0; i < todaySlots.length; i++) {
        const s = todaySlots[i], st = toMin(s.s), en = toMin(s.e);
        if (nowMin >= st && nowMin < en) { mode = "lesson"; cur = s; nxt = todaySlots[i + 1] || null; break; }
        const nx = todaySlots[i + 1];
        if (nx && nowMin >= en && nowMin < toMin(nx.s)) { mode = "break"; prev = s; nxt = nx; break; }
      }
    }
  }

  let dispDow = dow, dispItems = todayItems, off = 0;
  if (mode === "done" || mode === "weekend") {
    for (let o = 1; o <= 7; o++) {
      const cd = (dow + o) % 7, ci = getMergedDay(data, overrides, DAY_KEYS[cd]), cs = slotsFor(ci);
      if (cs.length) { mode = "nextday"; dispDow = cd; dispItems = ci; off = o; nxt = cs[0]; break; }
    }
  }

  const dk = DAY_KEYS[dispDow], dName = DAY_NAMES[dk] || "";
  const byNum = Object.fromEntries(dispItems.map(i => [i.num, i]));
  const dayLabel = (mode === "nextday" && off === 1) ? `ЗАВТРА · ${dName}` : dName;
  const past = new Set();
  if (mode !== "nextday") {
    for (const it of dispItems) {
      if (!hasSubj(it)) continue;
      if (mode === "lesson" && cur && it.num < cur.p) past.add(it.num);
      else if (mode === "break" && nxt && it.num < nxt.p) past.add(it.num);
    }
  }

  if (mode === "lesson") {
    const it = byNum[cur.p], rem = Math.max(0, toMin(cur.e) - nowMin), tot = Math.max(1, toMin(cur.e) - toMin(cur.s));
    const hStr = cur.h > 0 ? ` (${cur.h}/2)` : "";
    let nSubj = "Домой";
    if (nxt) nSubj = nxt.p === cur.p ? `2-я пол. (${nxt.s})` : `${shortSubj(byNum[nxt.p]?.subject)}${byNum[nxt.p]?.room ? ` (${byNum[nxt.p].room})` : ""}`;
    return { mode, online, dayLabel, badge: `ПАРА ${cur.p}${hStr}`, sub: it.room ? `· каб. ${it.room} · до ${cur.e}` : `· до ${cur.e}`, title: shortSubj(it.subject), note: it.note || "", ringText: String(rem), ringUnit: "МИН", ratio: rem / tot, nextLabel: nxt?.p === cur.p ? "Перерыв 5 мин:" : "Далее:", nextSubj: nSubj, items: dispItems, hlPair: cur.p, past };
  }
  if (mode === "break") {
    const ni = byNum[nxt.p], rem = Math.max(0, toMin(nxt.s) - nowMin), tot = Math.max(1, toMin(nxt.s) - toMin(prev.e));
    const tag = tot <= 5 ? "5-МИНУТКА" : "ПЕРЕМЕНА";
    const nSubj = prev.p === nxt.p ? `${shortSubj(ni.subject)} (2/2)` : `${shortSubj(ni.subject)}${ni.room ? ` (${ni.room})` : ""}`;
    return { mode, online, dayLabel, badge: tag, sub: ni.room ? `· каб. ${ni.room} · в ${nxt.s}` : `· в ${nxt.s}`, title: "Перемена", note: ni.note ? `Далее: ${ni.note}` : "", ringText: String(rem), ringUnit: "МИН", ratio: rem / tot, nextLabel: prev.p === nxt.p ? "Продолжение:" : "Далее:", nextSubj: nSubj, items: dispItems, hlPair: nxt.p, past };
  }
  if (mode === "before" || mode === "nextday") {
    const it = byNum[nxt.p], diff = Math.max(1, toMin(nxt.s) - nowMin), clk = mode === "nextday" || diff > 99;
    const pfx = nxt.p === 2 ? "Ко 2-й паре" : `К ${nxt.p}-й паре`;
    return { mode, online, dayLabel, badge: `ПАРА ${nxt.p}`, sub: it.room ? `· каб. ${it.room}${mode === "before" ? ` · в ${nxt.s}` : ""}` : (mode === "before" ? `· в ${nxt.s}` : ""), title: shortSubj(it.subject), note: it.note || "", ringText: clk ? nxt.s : String(diff), ringUnit: clk ? "СТАРТ" : "МИН", ratio: clk ? 1 : Math.min(1, diff / Math.max(diff, 30)), nextLabel: mode === "before" ? `${pfx}:` : `Старт в ${nxt.s}`, nextSubj: mode === "before" ? `через ${diff} мин` : pfx, items: dispItems, hlPair: nxt.p, past };
  }
  return { mode: "weekend", online, dayLabel, badge: "ВЫХОДНОЙ", sub: "", title: "Пар нет", note: "", ringText: "—", ringUnit: "", ratio: 0, nextLabel: "Отдых", nextSubj: "Свободный день", items: dispItems, hlPair: null, past };
}

function drawRounded(dc, x, y, w, h, r, fill, stroke, strokeW) {
  const p = new Path();
  const cr = Math.min(r, w / 2, h / 2);
  p.addRoundedRect(new Rect(x, y, w, h), cr, cr);
  if (fill) { dc.addPath(p); dc.setFillColor(fill); dc.fillPath(); }
  if (stroke && strokeW > 0) { dc.addPath(p); dc.setStrokeColor(stroke); dc.setLineWidth(strokeW); dc.strokePath(); }
}

function drawSoftOrb(dc, cx, cy, maxR, hex, maxAlpha) {
  for (let i = 5; i >= 1; i--) {
    const r = maxR * (i / 5);
    const a = maxAlpha * (1 - (i - 1) / 5) * 0.34;
    dc.setFillColor(new Color(hex, a));
    dc.fillEllipse(new Rect(cx - r, cy - r, r * 2, r * 2));
  }
}

function drawArc(dc, cx, cy, r, ratio, color, lineW) {
  const steps = Math.max(8, Math.round(48 * ratio));
  const endAng = -Math.PI / 2 + Math.PI * 2 * ratio;
  const p = new Path();
  for (let i = 0; i <= steps; i++) {
    const ang = -Math.PI / 2 + (endAng + Math.PI / 2) * (i / steps);
    const px = cx + r * Math.cos(ang), py = cy + r * Math.sin(ang);
    if (i === 0) p.move(new Point(px, py)); else p.addLine(new Point(px, py));
  }
  dc.addPath(p);
  dc.setStrokeColor(color);
  dc.setLineWidth(lineW);
  dc.strokePath();
}

function drawWidgetCanvas(st, cfg, family) {
  const isLarge = family === "large";
  const W = isLarge ? 720 : 720;
  const H = isLarge ? 720 : 340;
  const u = Math.min(W / 340, H / 160);
  const fs = cfg.fontScale || 1.0;

  const dc = new DrawContext();
  dc.size = new Size(W, H);
  dc.opaque = false;
  dc.respectScreenScale = false;

  const base = THEMES[cfg.theme] || THEMES.NEW_YEAR;
  let acHex = /^#[0-9a-f]{6}$/i.test(cfg.accentHex) ? cfg.accentHex : base.accent;
  if (base.light && acHex.toUpperCase() === "#F4F4F5") acHex = "#18181B";

  const bgPhoto = cfg.widgetBgMode === "PHOTO" ? readDataUrlImage(WID_BG_PATH) : null;
  const hasPhoto = !!bgPhoto;
  const isLight = base.light && !hasPhoto;
  const txtP = new Color(hasPhoto ? "#FFFFFF" : base.text);
  const txtS = new Color(hasPhoto ? "#D4D4DC" : base.sub);
  const txtM = new Color(hasPhoto ? "#9A9AA8" : base.muted);
  const acFinalHex = (hasPhoto && isDarkHex(acHex)) ? "#FFFFFF" : acHex;
  const cAc = new Color(acFinalHex);
  const bgA = Math.max(0, Math.min(1, (cfg.widgetBgAlpha ?? 95) / 100));
  const inten = Math.max(0.15, Math.min(1, (cfg.auroraIntensity ?? 72) / 100));

  // 1. Фон виджета (4 режима)
  if (hasPhoto) {
    const imgW = bgPhoto.size.width, imgH = bgPhoto.size.height;
    const sc = Math.max(W / imgW, H / imgH);
    const dw = imgW * sc, dh = imgH * sc;
    dc.drawImageInRect(bgPhoto, new Rect((W - dw) / 2, (H - dh) / 2, dw, dh));
    dc.setFillColor(new Color("#07080C", (cfg.widgetPhotoDim ?? 52) / 100));
    dc.fillRect(new Rect(0, 0, W, H));
  } else if (cfg.widgetBgMode === "AURORA" || cfg.widgetBgMode === "PHOTO") {
    dc.setFillColor(new Color(base.bg, bgA));
    dc.fillRect(new Rect(0, 0, W, H));
    const oa = (isLight ? 0.45 : 0.65) * inten * bgA;
    drawSoftOrb(dc, W * 0.14, H * 0.10, W * 0.50, cfg.auroraColor1 || base.a1, oa);
    drawSoftOrb(dc, W * 0.88, H * 0.90, W * 0.48, cfg.auroraColor2 || base.a2, oa * 0.9);
    drawSoftOrb(dc, W * 0.48, H * 0.48, W * 0.36, cfg.auroraColor3 || base.a3, oa * 0.6);
  } else if (cfg.widgetBgMode === "GRADIENT") {
    dc.setFillColor(new Color(base.bg, bgA));
    dc.fillRect(new Rect(0, 0, W, H));
    const ga = 0.55 * inten * bgA;
    drawSoftOrb(dc, W * 0.15, H * 0.20, W * 0.65, cfg.auroraColor1 || base.a1, ga);
    drawSoftOrb(dc, W * 0.85, H * 0.80, W * 0.65, cfg.auroraColor2 || base.a2, ga * 0.9);
  } else {
    dc.setFillColor(new Color(base.card, bgA));
    dc.fillRect(new Rect(0, 0, W, H));
  }

  // 2. Частицы
  if (cfg.particleMode && cfg.particleMode !== "NONE") {
    let seed = 202612;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    const cnt = Math.max(10, Math.min(40, Math.round((cfg.particleCount || 48) / 2)));
    const sMul = ((cfg.particleSize || 100) / 100) * u;
    const conf = ["#EF4444","#F59E0B","#10B981","#38BDF8","#EC4899"];
    for (let i = 0; i < cnt; i++) {
      const px = rnd() * W, py = rnd() * H, r = (1.2 + rnd() * 2.1) * sMul;
      if (cfg.particleMode === "RAIN") {
        const p = new Path(); p.move(new Point(px, py)); p.addLine(new Point(px - 2 * u, py + 7 * sMul));
        dc.addPath(p); dc.setStrokeColor(new Color(isLight ? "#3B82F6" : "#BAE6FD", 0.35)); dc.setLineWidth(0.9 * u); dc.strokePath();
      } else {
        const col = cfg.particleMode === "CONFETTI" ? conf[i % 5]
          : (cfg.particleMode === "SAKURA" ? "#F9A8D4"
          : (cfg.particleMode === "SNOW" ? (isLight ? "#60A5FA" : "#FFFFFF") : acFinalHex));
        dc.setFillColor(new Color(col, 0.25 + rnd() * 0.45));
        dc.fillEllipse(new Rect(px - r, py - r, r * 2, r * 2));
      }
    }
  }

  // 3. Сетка и отступы
  const dMul = { COMPACT: 0.84, NORMAL: 1.0, SPACIOUS: 1.15 }[cfg.widgetDensity] || 1.0;
  const topExtra = (cfg.snowCapsWidget || cfg.garlandEnabled) ? 4 * u : 0;
  const padX = 14 * u * dMul, padY = 12 * u * dMul + topExtra, botPad = 12 * u * dMul;
  const splitX = W * 0.52, leftW = splitX - padX - 8 * u;

  // Верхняя строка: точка + день
  const topY = padY + 2 * u;
  dc.setFillColor(new Color(st.online ? base.ok : base.warn));
  dc.fillEllipse(new Rect(padX, topY + 2.5 * u, 5.4 * u, 5.4 * u));
  dc.setFont(resolveFont(cfg.font, 8.3 * u * fs, true));
  dc.setTextColor(txtS); dc.setTextAlignedLeft();
  dc.drawTextInRect(cutStr(st.dayLabel, 24), new Rect(padX + 9 * u, topY, leftW - 9 * u, 13 * u));

  // Мета-строка пары (всегда выбранный акцент!)
  const metaY = topY + 14.5 * u;
  const subM = cfg.showRooms ? st.sub : st.sub.replace(/·\s*каб\.\s*[^·]+/, "").trim();
  dc.setFont(resolveFont(cfg.font, 9.5 * u * fs, true));
  dc.setTextColor(cAc);
  dc.drawTextInRect(cutStr(`${st.badge} ${subM}`.trim(), 26), new Rect(padX, metaY, leftW, 14 * u));

  // Название предмета
  const titleY = metaY + 13 * u;
  const tSize = (st.title.length > 11 ? 17.5 : 20.5) * u * fs;
  dc.setFont(resolveFont(cfg.font, tSize, true));
  dc.setTextColor(txtP);
  dc.drawTextInRect(cutStr(st.title, 16), new Rect(padX, titleY, leftW, 27 * u));

  // Пометка
  if (cfg.showNotes && st.note) {
    const ny = titleY + 25 * u;
    const nStr = cutStr(st.note.toUpperCase(), 18);
    const nw = Math.min(leftW, (nStr.length * 5.2 + 10) * u);
    drawRounded(dc, padX, ny, nw, 13 * u, 4 * u, new Color(base.warn, 0.2), null, 0);
    dc.setFont(resolveFont(cfg.font, 7.2 * u * fs, true));
    dc.setTextColor(new Color(base.warn));
    dc.drawTextInRect(nStr, new Rect(padX + 5 * u, ny + 2 * u, nw - 8 * u, 11 * u));
  }

  // Нижний блок таймера (4 стиля)
  const botY = H - botPad;
  const trackC = hasPhoto ? new Color("#FFFFFF", 0.2) : (isLight ? new Color(base.cardAlt) : new Color("#FFFFFF", 0.14));
  const ratio = Math.max(0, Math.min(1, st.ratio || 0));

  if (cfg.timerStyle === "BAR") {
    const bh = 4.4 * u, by = botY - bh, bw = splitX - 10 * u - padX;
    drawRounded(dc, padX, by, bw, bh, bh / 2, trackC, null, 0);
    if (ratio > 0) drawRounded(dc, padX, by, Math.max(bh, bw * ratio), bh, bh / 2, cAc, null, 0);
    dc.setFont(resolveFont(cfg.font, 14 * u * fs, true)); dc.setTextColor(txtP);
    dc.drawTextInRect(`${st.ringText} ${st.ringUnit.toLowerCase()}`.trim(), new Rect(padX, by - 19 * u, bw, 18 * u));
    dc.setFont(resolveFont(cfg.font, 8.8 * u * fs, false)); dc.setTextColor(txtS); dc.setTextAlignedRight();
    dc.drawTextInRect(cutStr(`→ ${st.nextSubj}`, 16), new Rect(padX, by - 15 * u, bw, 14 * u));
    dc.setTextAlignedLeft();
  } else if (cfg.timerStyle === "MINIMAL") {
    dc.setFont(resolveFont(cfg.font, 14 * u * fs, true)); dc.setTextColor(txtP);
    dc.drawTextInRect(`${st.ringText} ${st.ringUnit.toLowerCase()}`.trim(), new Rect(padX, botY - 28 * u, leftW, 18 * u));
    dc.setFont(resolveFont(cfg.font, 9.2 * u * fs, false)); dc.setTextColor(txtS);
    dc.drawTextInRect(cutStr(`${st.nextLabel} ${st.nextSubj}`, 24), new Rect(padX, botY - 11 * u, leftW, 14 * u));
  } else {
    const isPill = cfg.timerStyle === "PILL";
    const hudH = 46 * u, hx = padX, hy = botY - hudH, hw = splitX - 9.5 * u - padX;
    if (isPill) {
      drawRounded(dc, hx, hy, hw, hudH, 13 * u, isLight ? new Color(base.cardAlt, 0.85) : new Color("#FFFFFF", 0.1), isLight ? new Color(base.border) : new Color("#FFFFFF", 0.15), 0.9 * u);
    }
    const r = (isPill ? 16 : 17.5) * u;
    const cx = isPill ? hx + 23 * u : padX + r + u;
    const cy = isPill ? hy + hudH / 2 : botY - r - u;
    dc.setStrokeColor(trackC); dc.setLineWidth(3.4 * u);
    dc.strokeEllipse(new Rect(cx - r, cy - r, r * 2, r * 2));
    if (ratio > 0) drawArc(dc, cx, cy, r, Math.max(0.04, ratio), cAc, 3.4 * u);

    dc.setTextAlignedCenter();
    const isTime = st.ringText.length > 3;
    dc.setFont(resolveFont(cfg.font, (isTime ? 8.8 : 11.5) * u * fs, true));
    dc.setTextColor(txtP);
    dc.drawTextInRect(st.ringText, new Rect(cx - r, cy - (st.ringUnit ? 9.5 : 6.5) * u, r * 2, 14 * u));
    if (st.ringUnit) {
      dc.setFont(resolveFont(cfg.font, 5.6 * u * fs, true)); dc.setTextColor(txtM);
      dc.drawTextInRect(st.ringUnit, new Rect(cx - r, cy + 2 * u, r * 2, 9 * u));
    }
    dc.setTextAlignedLeft();
    const nx = cx + r + 8 * u, nMax = (isPill ? hx + hw - 5 * u : splitX - 8 * u) - nx;
    dc.setFont(resolveFont(cfg.font, 8.4 * u * fs, false)); dc.setTextColor(txtM);
    dc.drawTextInRect(cutStr(st.nextLabel, 17), new Rect(nx, cy - 11.5 * u, nMax, 12 * u));
    dc.setFont(resolveFont(cfg.font, 10.2 * u * fs, true)); dc.setTextColor(txtP);
    dc.drawTextInRect(cutStr(st.nextSubj, 16), new Rect(nx, cy + 0.5 * u, nMax, 14 * u));
  }

  // Вертикальный разделитель
  const divP = new Path(); divP.move(new Point(splitX, padY)); divP.addLine(new Point(splitX, botY));
  dc.addPath(divP); dc.setStrokeColor(new Color(isLight ? "#000000" : "#FFFFFF", 0.14)); dc.setLineWidth(0.9 * u); dc.strokePath();

  // Правая колонка пар (4..7 пар)
  const lL = splitX + 9 * u, lR = W - padX, cnt = st.items.length || 1;
  const gap = (cnt >= 6 ? 2.2 : (cnt === 5 ? 3.2 : 4.6)) * u * dMul;
  const rowH = Math.min(31 * u, (H - padY - botPad - gap * (cnt - 1)) / cnt);
  const rSc = Math.max(0.64, Math.min(1, rowH / (29.5 * u)));
  let curY = padY + (H - padY - botPad - (rowH * cnt + gap * (cnt - 1))) / 2;

  for (const it of st.items) {
    const empty = !hasSubj(it), hl = st.hlPair === it.num, past = !hl && st.past.has(it.num);
    const aMul = hl ? 1 : (empty ? 0.34 : (past ? 0.45 : 0.94));
    const rr = Math.max(3, Math.min(10, (cfg.cornerRadiusDp || 22) * 0.42)) * u;
    const rowFill = hl ? new Color(acFinalHex, isLight ? 0.16 : 0.24)
      : new Color(isLight ? "#000000" : "#FFFFFF", (isLight ? 0.06 : 0.08) * aMul);
    drawRounded(dc, lL, curY, lR - lL, rowH, rr, rowFill, hl ? new Color(acFinalHex, 0.72) : null, hl ? 1.1 * u : 0);

    if (hl) drawRounded(dc, lL + 1.4 * u, curY + rowH * 0.2, 2.4 * u, rowH * 0.6, 1.5 * u, cAc, null, 0);

    const midY = curY + rowH / 2;
    dc.setFont(resolveFont(cfg.font, 9 * u * rSc * fs, true));
    dc.setTextColor(hl ? cAc : new Color(hasPhoto ? "#9A9AA8" : base.muted, aMul));
    dc.drawTextInRect(past ? "✓" : String(it.num), new Rect(lL + 7.5 * u, midY - 6 * u * rSc, 14 * u, 13 * u * rSc));

    let rEdge = lR - 5 * u;
    if (!empty && cfg.showRooms && it.room) {
      const rStr = String(it.room);
      const tw = Math.max(17 * u, (rStr.length * 5.2 + 8) * u), th = Math.min(rowH - 4 * u, 15 * u * rSc);
      drawRounded(dc, rEdge - tw, midY - th / 2, tw, th, 4.5 * u, hl ? new Color(acFinalHex, 0.24) : new Color(isLight ? "#000000" : "#FFFFFF", 0.1), null, 0);
      dc.setFont(resolveFont(cfg.font, 8.2 * u * rSc * fs, true));
      dc.setTextColor(hl ? txtP : txtS); dc.setTextAlignedCenter();
      dc.drawTextInRect(rStr, new Rect(rEdge - tw, midY - 5.2 * u * rSc, tw, 12 * u * rSc));
      dc.setTextAlignedLeft();
      rEdge -= tw + 3.5 * u;
    }

    if (!empty && cfg.showNotes && shortNote(it.note)) {
      const nl = shortNote(it.note).toUpperCase();
      const tw = (nl.length * 4.8 + 7) * u, th = Math.min(rowH - 4 * u, 14 * u * rSc);
      drawRounded(dc, rEdge - tw, midY - th / 2, tw, th, 4 * u, new Color(base.warn, 0.2), null, 0);
      dc.setFont(resolveFont(cfg.font, 7 * u * rSc * fs, true));
      dc.setTextColor(new Color(base.warn)); dc.setTextAlignedCenter();
      dc.drawTextInRect(nl, new Rect(rEdge - tw, midY - 4.6 * u * rSc, tw, 11 * u * rSc));
      dc.setTextAlignedLeft();
      rEdge -= tw + 3.5 * u;
    }

    const nameX = lL + 19 * u, maxChars = Math.max(5, Math.floor((rEdge - nameX) / (5.8 * u * rSc * fs)));
    dc.setFont(resolveFont(cfg.font, 10 * u * rSc * fs, hl));
    dc.setTextColor(hl ? txtP : new Color(hasPhoto ? "#FFFFFF" : base.text, aMul));
    dc.drawTextInRect(cutStr(empty ? "—" : shortSubj(it.subject), maxChars), new Rect(nameX, midY - 6.5 * u * rSc, Math.max(10, rEdge - nameX), 14 * u * rSc));

    curY += rowH + gap;
  }

  // Снежная шапка и гирлянда
  if (cfg.snowCapsWidget) {
    const sp = new Path();
    sp.move(new Point(0, 0)); sp.addLine(new Point(W, 0)); sp.addLine(new Point(W, 6 * u));
    sp.addQuadCurve(new Point(W * 0.5, 6 * u), new Point(W * 0.75, 13 * u));
    sp.addQuadCurve(new Point(0, 6 * u), new Point(W * 0.25, 13 * u));
    sp.closeSubpath();
    dc.addPath(sp); dc.setFillColor(new Color("#FFFFFF", 0.88)); dc.fillPath();
  }
  if (cfg.garlandEnabled) {
    const bulbs = ["#FF4D4D","#FFD166","#2EC4B6","#38BDF8","#FF85C0"];
    const gp = new Path();
    gp.move(new Point(0, 2 * u)); gp.addQuadCurve(new Point(W * 0.5, 2.5 * u), new Point(W * 0.25, 8 * u));
    gp.addQuadCurve(new Point(W, 2 * u), new Point(W * 0.75, 8 * u));
    dc.addPath(gp); dc.setStrokeColor(new Color("#CBD5E1", 0.45)); dc.setLineWidth(0.9 * u); dc.strokePath();
    for (let i = 0; i < 11; i++) {
      const t = (i + 0.5) / 11, x = t * W, lt = t <= 0.5 ? t * 2 : (t - 0.5) * 2;
      const y = (1 - lt) * (1 - lt) * 2 * u + 2 * (1 - lt) * lt * 8 * u + lt * lt * 2.5 * u + 3 * u;
      dc.setFillColor(new Color(bulbs[i % 5], 0.32)); dc.fillEllipse(new Rect(x - 5 * u, y - 5 * u, 10 * u, 10 * u));
      dc.setFillColor(new Color(bulbs[i % 5])); dc.fillEllipse(new Rect(x - 2 * u, y - 2 * u, 4 * u, 4 * u));
    }
  }

  return dc.getImage();
}

function buildLockOrSmall(st, cfg) {
  const base = THEMES[cfg.theme] || THEMES.NEW_YEAR;
  const ac = /^#[0-9a-f]{6}$/i.test(cfg.accentHex) ? cfg.accentHex : base.accent;
  const w = new ListWidget();
  w.backgroundColor = new Color(base.bg);
  w.setPadding(10, 12, 10, 12);
  const t1 = w.addText(`${st.dayLabel} · ${st.badge}`);
  t1.font = Font.boldSystemFont(9); t1.textColor = new Color(ac); t1.lineLimit = 1;
  w.addSpacer(2);
  const t2 = w.addText(st.title);
  t2.font = Font.boldSystemFont(16); t2.textColor = new Color(base.text); t2.lineLimit = 1;
  w.addSpacer(2);
  const t3 = w.addText(`${st.ringText} ${st.ringUnit.toLowerCase()} · ${st.nextSubj}`);
  t3.font = Font.systemFont(10); t3.textColor = new Color(base.sub); t3.lineLimit = 1;
  return w;
}

async function pingAnalytics(store, family) {
  const now = Date.now();
  if (now - (store.cfg.lastPing || 0) < 7200000) return;
  store.cfg.lastPing = now;
  saveStore(store);
  const c = store.cfg;
  const qs = `id=${encodeURIComponent(c.installId)}&platform=ios_widget_${family}&theme=${c.theme.toLowerCase()}&accent=${encodeURIComponent(c.accentHex)}&bgMode=${c.widgetBgMode.toLowerCase()}&particles=${c.particleMode.toLowerCase()}&font=${c.font.toLowerCase()}&snowCaps=${c.snowCapsWidget}&garland=${c.garlandEnabled}&version=2.0`;
  try { const r = new Request(`${ANALYTICS_URL}?${qs}`); r.timeoutInterval = 4; await r.loadString(); } catch (_) {}
}

async function openFullApp(store) {
  let html = "";
  try {
    const req = new Request(`${APP_HTML_RAW}?t=${Date.now()}`);
    req.timeoutInterval = 6;
    const res = await req.loadString();
    if (res && res.includes("__KTMOPS_LOAD_FROM_HOST__")) {
      html = res;
      fm.writeString(HTML_PATH, html);
    }
  } catch (_) {}
  if (!html && fm.fileExists(HTML_PATH)) html = fm.readString(HTML_PATH);
  if (!html) { Safari.open(APP_BASE_URL + "app.html"); return; }

  const wv = new WebView();
  await wv.loadHTML(html, APP_BASE_URL);

  const payload = {
    cfg: store.cfg,
    overrides: store.overrides,
    teachers: store.teachers,
    homework: store.homework,
    widgetBgData: fm.fileExists(WID_BG_PATH) ? fm.readString(WID_BG_PATH) : "",
    appBgData: fm.fileExists(APP_BG_PATH) ? fm.readString(APP_BG_PATH) : ""
  };
  await wv.evaluateJavaScript(`window.__KTMOPS_LOAD_FROM_HOST__(${JSON.stringify(JSON.stringify(payload))}); true;`);

  const pullAndSave = async () => {
    try {
      const exported = await wv.evaluateJavaScript(`window.__KTMOPS_EXPORT_FOR_HOST__();`);
      if (!exported) return;
      const p = JSON.parse(exported);
      const nextStore = {
        cfg: Object.assign(defaultCfg(), p.cfg || {}),
        overrides: p.overrides || {},
        teachers: p.teachers || {},
        homework: p.homework || {}
      };
      saveStore(nextStore, p.widgetBgData || "", p.appBgData || "");
    } catch (_) {}
  };

  wv.shouldAllowRequest = (req) => {
    if (req.url && req.url.startsWith("ktmops://sync")) {
      pullAndSave();
      return false;
    }
    return true;
  };

  await wv.present(true);
  await pullAndSave();
}

// === ТОЧКА ВХОДА ===
const store = loadStore();
const family = config.widgetFamily || "medium";

if (config.runsInWidget) {
  await pingAnalytics(store, family);
  const { data, online } = await fetchSchedule(store.cfg);
  const st = computeState(data, store.overrides, online);
  if (family === "accessoryRectangular" || family === "small") {
    Script.setWidget(buildLockOrSmall(st, store.cfg));
  } else {
    const w = new ListWidget();
    w.setPadding(0, 0, 0, 0);
    w.backgroundImage = drawWidgetCanvas(st, store.cfg, family);
    w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);
    Script.setWidget(w);
  }
} else {
  await openFullApp(store);
}
Script.complete();
