import json, re, urllib.request, ssl
from datetime import datetime, timedelta, timezone
import pdfplumber

URL = "https://www.ktmops.ru/students/raspisanie/"
MSK = timezone(timedelta(hours=3))

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
html = urllib.request.urlopen(req, context=ctx).read().decode("utf-8", errors="ignore")

raw_pdfs = re.findall(r'href=["\'](/upload/medialibrary/[^"\']+\.pdf)["\']', html, re.I)
pdfs = list(dict.fromkeys(raw_pdfs))
if not pdfs:
    raise RuntimeError("PDF не найден на странице")

def extract_dates(text):
    found = []
    for d_str in re.findall(r"\b(\d{2}\.\d{2}\.\d{4})\b", text):
        try:
            found.append(datetime.strptime(d_str, "%d.%m.%Y").date())
        except ValueError:
            pass
    return sorted(set(found))

candidates = []
for idx, rel_url in enumerate(pdfs):
    full_url = "https://www.ktmops.ru" + rel_url
    tmp_name = f"tmp_{idx}.pdf"
    try:
        urllib.request.urlretrieve(full_url, tmp_name)
        with pdfplumber.open(tmp_name) as pdf:
            full_text = "\n".join((p.extract_text() or "") for p in pdf.pages)
            if "РУ-1" not in full_text or "ТЭ-1" not in full_text:
                continue
            dates = extract_dates(full_text)
            if dates:
                max_date = max(dates)
                week_dates = [d for d in dates if (max_date - d).days <= 6]
                min_date = min(week_dates)
            else:
                min_date = datetime(2000, 1, 1).date()
                max_date = min_date
                week_dates = []
            candidates.append((min_date, max_date, idx, full_url, tmp_name, week_dates))
    except Exception:
        continue

if not candidates:
    raise RuntimeError("Не найден PDF с расписанием для РУ-1 / ТЭ-1")

# Определяем целевую дату по Москве: переключаемся на следующую неделю только в сб после 18:00 или в вс
now_msk = datetime.now(MSK)
if now_msk.weekday() == 6:
    target_date = now_msk.date() + timedelta(days=1)
elif now_msk.weekday() == 5 and now_msk.hour >= 18:
    target_date = now_msk.date() + timedelta(days=2)
else:
    target_date = now_msk.date()

# 1. Ищем PDF, который покрывает текущую (целевую) неделю (с запасом до субботы, если указано Пн–Пт)
matching = [
    c for c in candidates
    if c[0] <= target_date <= max(c[1], c[0] + timedelta(days=5))
]

if matching:
    # Если на текущую неделю несколько версий PDF — берём самый свежий
    matching.sort(key=lambda x: (x[1], x[2]))
    chosen = matching[-1]
else:
    # 2. Если на целевую дату PDF нет — берём ближайшую будущую, иначе последнюю прошедшую
    upcoming = [c for c in candidates if c[0] >= target_date]
    if upcoming:
        upcoming.sort(key=lambda x: (x[0], -x[2]))
        chosen = upcoming[0]
    else:
        candidates.sort(key=lambda x: (x[1], x[2]))
        chosen = candidates[-1]

_, _, _, pdf_url, best_pdf_path, best_dates = chosen

days_keys = ["mon", "tue", "wed", "thu", "fri", "sat"]
day_ru = ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота"]
schedule = {d: [] for d in days_keys}
period_title = ""
if len(best_dates) >= 2:
    period_title = f"с {best_dates[0].strftime('%d.%m.%Y')} по {best_dates[-1].strftime('%d.%m.%Y')}"

NOTE_PATTERNS = [
    (r"диф(?:ференцированный|\.)?\s*зач[её]т", "диф. зачёт"),
    (r"семестров(?:ая|ой|ое)", "семестровая"),
    (r"экзамен", "экзамен"),
    (r"зач[её]т", "зачёт"),
    (r"контрольн(?:ая|ой)", "контрольная"),
    (r"практическ(?:ая|ой)", "практическая"),
    (r"консультац(?:ия|ии)", "консультация"),
    (r"срез", "срез"),
    (r"дистант|онлайн", "дистант"),
]

def parse_subject_teacher_note(raw):
    if not raw:
        return "—", "", ""

    notes = []
    for rx, label in NOTE_PATTERNS:
        if re.search(rx, raw, re.I) and label not in notes:
            notes.append(label)

    teachers = []
    for grp in re.findall(r"\(([^)]+)\)", raw):
        cleaned = re.sub(r"\s+", " ", grp).strip(" ,;-")
        test_only_note = cleaned
        for rx, _ in NOTE_PATTERNS:
            test_only_note = re.sub(rx, "", test_only_note, flags=re.I)
        test_only_note = test_only_note.strip(" ,;.-")
        if len(test_only_note) >= 3 and test_only_note not in teachers:
            teachers.append(test_only_note)

    s = re.sub(r"\([^)]*\)", "", raw)
    for rx, _ in NOTE_PATTERNS:
        s = re.sub(r"[,;:\-\s]*" + rx + r"[,;:\-\s]*", " ", s, flags=re.I)

    s = re.sub(r"\s+", " ", s).strip(" ,.-")
    return (s if s else "—"), ", ".join(teachers), ", ".join(notes)

TIME_TO_PAIR = {
    "9:00": 1, "09:00": 1,
    "10:35": 2,
    "12:30": 3,
    "14:05": 4,
    "15:40": 5,
    "17:05": 6,
    "18:30": 7,
}

all_words = []
page_offset_y = 0.0
with pdfplumber.open(best_pdf_path) as pdf:
    for page in pdf.pages:
        for w in page.extract_words(keep_blank_chars=False):
            w_copy = dict(w)
            w_copy["gy0"] = w["top"] + page_offset_y
            w_copy["gy1"] = w["bottom"] + page_offset_y
            all_words.append(w_copy)
        page_offset_y += page.height + 20.0

ru_words = [w for w in all_words if "РУ-1" in w["text"]]
if not ru_words:
    raise RuntimeError("Не найдена строка РУ-1 в тексте PDF")
header_y = ru_words[0]["gy0"]

next_group_ys = [
    w["gy0"] for w in all_words
    if w["gy0"] > header_y + 25
    and re.match(r"^[А-ЯЁ]{1,5}-\d", w["text"])
    and "РУ-1" not in w["text"]
    and "ТЭ-1" not in w["text"]
]
end_y = min(next_group_ys) if next_group_ys else page_offset_y

block_words = [w for w in all_words if header_y + 8 <= w["gy0"] < end_y - 3]

day_headers = []
for idx, d_name in enumerate(day_ru):
    matches = [w for w in block_words if d_name in w["text"].lower() and w["gy0"] < header_y + 45]
    if matches:
        day_headers.append((matches[0]["x0"], idx, days_keys[idx]))
day_headers.sort(key=lambda x: x[0])

time_hdr = [w for w in block_words if w["text"] == "Время" and w["gy0"] < header_y + 45]
left_edge = (time_hdr[0]["x1"] + 2) if time_hdr else (day_headers[0][0] - 45)

col_bounds = []
for i, (x_pos, d_idx, d_key) in enumerate(day_headers):
    x_min = left_edge if i == 0 else (day_headers[i - 1][0] + x_pos) / 2.0
    x_max = 9999.0 if i == len(day_headers) - 1 else (x_pos + day_headers[i + 1][0]) / 2.0
    col_bounds.append((d_key, x_min, x_max))

pair_anchors = []
for w in block_words:
    if w["x0"] < left_edge + 15:
        t_clean = w["text"].strip()
        if t_clean in TIME_TO_PAIR:
            p_num = TIME_TO_PAIR[t_clean]
            if not any(p[0] == p_num for p in pair_anchors):
                pair_anchors.append((p_num, w["gy0"]))
pair_anchors.sort(key=lambda x: x[1])

for idx, (p_num, y_anchor) in enumerate(pair_anchors):
    y_min = y_anchor - 18.0
    y_max = (pair_anchors[idx + 1][1] - 18.0) if idx + 1 < len(pair_anchors) else (end_y - 3.0)

    for d_key, x_min, x_max in col_bounds:
        cell_words = [
            w for w in block_words
            if y_min <= w["gy0"] < y_max and x_min <= (w["x0"] + w["x1"]) / 2.0 <= x_max
        ]
        cell_words.sort(key=lambda w: (round(w["gy0"] / 4.0), w["x0"]))

        room_parts = []
        subj_parts = []
        for w in cell_words:
            if w["x0"] > x_max - 26 and re.match(r"^(\d{1,3}|с\.?з\.?)$", w["text"], re.I):
                room_parts.append(w["text"])
            else:
                subj_parts.append(w["text"])

        subj_clean, teacher_clean, note_clean = parse_subject_teacher_note(" ".join(subj_parts))
        room_clean = "".join(room_parts)
        schedule[d_key].append({
            "num": p_num,
            "subject": subj_clean,
            "room": room_clean,
            "teacher": teacher_clean,
            "note": note_clean
        })

with open("schedule.json", "w", encoding="utf-8") as f:
    json.dump({"period": period_title, "pdf": pdf_url, "days": schedule}, f, ensure_ascii=False, indent=2)
