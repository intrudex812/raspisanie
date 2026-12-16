import json
import os
import re
import ssl
import time
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
import pdfplumber

URL = "https://www.ktmops.ru/students/raspisanie/"
OUTPUT_FILE = "schedule.json"
MSK = timezone(timedelta(hours=3))

DAYS_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat"]
DAY_RU = ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота"]
DAY_RU_SHORT = {"mon": "Пн", "tue": "Вт", "wed": "Ср", "thu": "Чт", "fri": "Пт", "sat": "Сб"}

# Диапазоны старта пар в минутах (исключают ложное срабатывание на время окончания 15:30, 17:00, 18:25)
PAIR_START_RANGES = [
    (1, 8 * 60 + 35, 9 * 60 + 30),
    (2, 10 * 60 + 28, 11 * 60 + 10),
    (3, 12 * 60 + 10, 13 * 60 + 5),
    (4, 13 * 60 + 58, 14 * 60 + 40),
    (5, 15 * 60 + 34, 16 * 60 + 20),
    (6, 17 * 60 + 2, 17 * 60 + 50),
    (7, 18 * 60 + 27, 19 * 60 + 20),
]

PAIR_START_MIN = {
    1: 9 * 60 + 0,
    2: 10 * 60 + 35,
    3: 12 * 60 + 30,
    4: 14 * 60 + 5,
    5: 15 * 60 + 40,
    6: 17 * 60 + 5,
    7: 18 * 60 + 30,
}

PAIR_END_MIN = {
    1: 10 * 60 + 25,
    2: 12 * 60 + 0,
    3: 13 * 60 + 55,
    4: 15 * 60 + 30,
    5: 17 * 60 + 0,
    6: 18 * 60 + 25,
    7: 19 * 60 + 50,
}

MONTH_MAP = {
    "январ": 1, "феврал": 2, "март": 3, "апрел": 4,
    "ма": 5, "июн": 6, "июл": 7, "август": 8,
    "сентябр": 9, "октябр": 10, "ноябр": 11, "декабр": 12,
}

NOTE_PATTERNS = [
    (r"консультац(?:ия|ии|ию)?\s+(?:перед|к|по)\s+диф(?:ференцированн\w*|\.)?\s*зач[её]т\w*", ["консультация", "диф. зачёт"]),
    (r"консультац(?:ия|ии|ию)?\s+(?:перед|к|по)\s+экзамен\w*", ["консультация", "экзамен"]),
    (r"консультац(?:ия|ии|ию)?\s+(?:перед|к|по)\s+зач[её]т\w*", ["консультация", "зачёт"]),
    (r"подготовк[аиу]?\s+к\s+экзамен\w*", ["экзамен"]),
    (r"диф(?:ференцированн\w*|\.)?\s*зач[её]т\w*", ["диф. зачёт"]),
    (r"семестров\w*\s+контрольн\w*\s+работ\w*", ["семестровая", "контрольная"]),
    (r"семестров\w*\s+(?:работ\w*|срез\w*|зач[её]т\w*)?", ["семестровая"]),
    (r"контрольн\w*\s+работ\w*", ["контрольная"]),
    (r"практическ\w*\s+работ\w*", ["практическая"]),
    (r"лабораторн\w*\s+работ\w*", ["лабораторная"]),
    (r"(?:перед\s+|к\s+|по\s+)?экзамен(?:ом|ами|ов|ах|а|у|е|ы)?(?:\s+по\s+(?:предмету|дисциплине|курсу|модулю))?\b", ["экзамен"]),
    (r"(?:перед\s+|к\s+|по\s+)?зач[её]т(?:ом|ами|ов|ах|а|у|е|ы)?(?:\s+по\s+(?:предмету|дисциплине|курсу|модулю))?\b", ["зачёт"]),
    (r"\bконтрольн(?:ая|ой|ую|ые)\b", ["контрольная"]),
    (r"\bпрактическ(?:ая|ой|ую|ие)\b", ["практическая"]),
    (r"\bконсультац(?:ия|ии|ию|ий)\b", ["консультация"]),
    (r"\bвходн\w*\s+срез\b|\bсрез\b", ["срез"]),
    (r"\bдистанцион\w*\b|\bдистант\w*\b|\bонлайн\b", ["дистант"]),
    (r"\bзамен[аы]\b", ["замена"]),
]

MERGED_SPECIAL_RX = re.compile(
    r"(экзамен\s+по\s+(?:предмету|дисциплине)|день\s+самоподготовки|самоподготовка|"
    r"учебная\s+практика|производственная\s+практика|каникулы|праздничный\s+день)",
    re.I,
)

LATIN_TO_CYR = str.maketrans({
    "A": "А", "B": "В", "C": "С", "E": "Е", "H": "Н", "K": "К",
    "M": "М", "O": "О", "P": "Р", "T": "Т", "X": "Х", "Y": "У",
    "a": "а", "c": "с", "e": "е", "o": "о", "p": "р", "x": "х", "y": "у",
})


def make_ssl_context():
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    return ctx


def fetch_bytes(url, retries=3, timeout=15):
    ctx = make_ssl_context()
    last_err = None
    for attempt in range(1, retries + 1):
        try:
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                    "Accept": "*/*",
                },
            )
            with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
                return resp.read()
        except Exception as e:
            last_err = e
            if attempt < retries:
                time.sleep(1.5 * attempt)
    raise last_err


def normalize_homoglyphs(text):
    return text.translate(LATIN_TO_CYR)


def is_target_group_text(text):
    norm = normalize_homoglyphs(text).upper()
    return ("РУ-1" in norm or "РУ 1" in norm) and ("ТЭ-1" in norm or "ТЭ 1" in norm)


def detect_pair_from_time_line(line_text):
    m = re.search(r"(\d{1,2})\s*[:.\-–]\s*(\d{2})", line_text)
    if not m:
        return None
    hh, mm = int(m.group(1)), int(m.group(2))
    if not (7 <= hh <= 21 and 0 <= mm <= 59):
        return None
    mins = hh * 60 + mm
    for p_num, lo, hi in PAIR_START_RANGES:
        if lo <= mins <= hi:
            return p_num
    return None


def closest_pair_for_time(time_str, allowed_pairs):
    m = re.match(r"^(\d{1,2}):(\d{2})$", time_str or "")
    if not m or not allowed_pairs:
        return allowed_pairs[0] if allowed_pairs else 1
    mins = int(m.group(1)) * 60 + int(m.group(2))
    return min(allowed_pairs, key=lambda p: abs(PAIR_START_MIN.get(p, 9 * 60) - mins))


def extract_pdf_links(html):
    links = []
    seen = set()
    for m in re.finditer(
        r'<a[^>]+href=["\']([^"\']+\.pdf(?:\?[^"\']*)?)["\'][^>]*>(.*?)</a>',
        html,
        re.I | re.S,
    ):
        href = m.group(1).strip()
        label = re.sub(r"<[^>]+>", " ", m.group(2))
        label = re.sub(r"\s+", " ", label).strip()
        full_url = urllib.parse.urljoin(URL, href)
        if full_url not in seen:
            seen.add(full_url)
            links.append((full_url, label))

    for m in re.finditer(r'href=["\']([^"\']*\.pdf(?:\?[^"\']*)?)["\']', html, re.I):
        full_url = urllib.parse.urljoin(URL, m.group(1).strip())
        if full_url not in seen:
            seen.add(full_url)
            links.append((full_url, ""))

    return links


def safe_date(y, m, d):
    try:
        if 2020 <= y <= 2035:
            return date(y, m, d)
    except ValueError:
        pass
    return None


def extract_dates(text, ref_year):
    if not text:
        return []
    found = []

    for m in re.finditer(r"\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b", text):
        d_obj = safe_date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
        if d_obj:
            found.append(d_obj)

    for m in re.finditer(r"\b(\d{1,2})\.(\d{1,2})\.(\d{2})(?!\d)", text):
        d_obj = safe_date(2000 + int(m.group(3)), int(m.group(2)), int(m.group(1)))
        if d_obj:
            found.append(d_obj)

    for m in re.finditer(r"\b(\d{1,2})\.(\d{1,2})\s*(?:по|-|–|—)\s*(\d{1,2})\.(\d{1,2})\.(\d{2,4})\b", text):
        d1, m1, d2, m2, y_raw = m.groups()
        y2 = int(y_raw) if len(y_raw) == 4 else 2000 + int(y_raw)
        y1 = y2 - 1 if (int(m1) == 12 and int(m2) == 1) else y2
        for y, mo, da in ((y1, int(m1), int(d1)), (y2, int(m2), int(d2))):
            d_obj = safe_date(y, mo, da)
            if d_obj:
                found.append(d_obj)

    for m in re.finditer(r"\b(\d{1,2})\.(\d{1,2})\s*(?:по|-|–|—)\s*(\d{1,2})\.(\d{1,2})(?!\.\d)", text):
        d1, m1, d2, m2 = map(int, m.groups())
        y2 = ref_year
        y1 = y2 - 1 if (m1 == 12 and m2 == 1) else y2
        for y, mo, da in ((y1, m1, d1), (y2, m2, d2)):
            d_obj = safe_date(y, mo, da)
            if d_obj:
                found.append(d_obj)

    month_rx = "|".join(MONTH_MAP.keys())
    for m in re.finditer(
        rf"\b(\d{{1,2}})\s*(?:по|-|–|—)\s*(\d{{1,2}})\s+({month_rx})[а-яё]*(?:\s+(\d{{4}}))?",
        text,
        re.I,
    ):
        d1, d2 = int(m.group(1)), int(m.group(2))
        mo = MONTH_MAP[m.group(3).lower()]
        yr = int(m.group(4)) if m.group(4) else ref_year
        for da in (d1, d2):
            d_obj = safe_date(yr, mo, da)
            if d_obj:
                found.append(d_obj)

    for m in re.finditer(rf"\b(\d{{1,2}})\s+({month_rx})[а-яё]*(?:\s+(\d{{4}}))?", text, re.I):
        da = int(m.group(1))
        mo = MONTH_MAP[m.group(2).lower()]
        yr = int(m.group(3)) if m.group(3) else ref_year
        d_obj = safe_date(yr, mo, da)
        if d_obj:
            found.append(d_obj)

    return sorted(set(found))


def resolve_week_range(header_text, full_text, link_label, url, today):
    decoded_url = urllib.parse.unquote(url)
    pools = [
        extract_dates(header_text, today.year),
        extract_dates(link_label, today.year),
        extract_dates(decoded_url, today.year),
        extract_dates(full_text, today.year),
    ]

    for pool in pools:
        recent = [d for d in pool if abs((d - today).days) <= 120]
        use_pool = recent if recent else pool
        if not use_pool:
            continue

        by_monday = {}
        for d in use_pool:
            mon = d - timedelta(days=d.weekday())
            by_monday.setdefault(mon, []).append(d)

        best_mon = max(
            by_monday.keys(),
            key=lambda mon: (
                len(by_monday[mon]),
                -abs((mon - today).days),
                mon,
            ),
        )
        cluster = sorted(by_monday[best_mon])
        sat = best_mon + timedelta(days=5)
        start_d = best_mon if len(cluster) < 2 else min(cluster[0], best_mon)
        end_d = sat if len(cluster) < 2 else max(cluster[-1], sat)
        if (end_d - start_d).days > 6:
            start_d, end_d = best_mon, sat
        return best_mon, start_d, end_d

    return None, None, None


def clean_hyphenation(text):
    return re.sub(r"([а-яёА-ЯЁ]{2,})-\s+([а-яё]{2,})", r"\1\2", text)


def parse_subject_teacher_note(raw):
    if not raw:
        return "—", "", ""

    text = clean_hyphenation(raw)
    text = re.sub(r"\s+", " ", text).strip()
    if not text or re.fullmatch(r"[-—–_.()]+", text):
        return "—", "", ""

    notes = []

    def add_note(lbl):
        if lbl and lbl not in notes:
            notes.append(lbl)

    for rx, labels in NOTE_PATTERNS:
        if re.search(rx, text, re.I):
            for lbl in labels:
                add_note(lbl)

    teachers = []
    for grp in re.findall(r"\(([^)]+)\)", text):
        cleaned = grp
        for rx, _ in NOTE_PATTERNS:
            cleaned = re.sub(rx, " ", cleaned, flags=re.I)
        cleaned = re.sub(r"\b(?:1|2)\s*п/?г\.?\b", " ", cleaned, flags=re.I)
        cleaned = re.sub(r"\s+", " ", cleaned).strip(" ,;.-–:()")
        if len(cleaned) >= 3 and re.search(r"[А-ЯЁа-яё]{2,}", cleaned):
            if cleaned not in teachers:
                teachers.append(cleaned)

    s = re.sub(r"\([^)]*\)", " ", text)
    # Убираем лишние незакрытые/лишние скобки вроде "(Бурзун М.С.) ),"
    s = re.sub(r"[()]+", " ", s)

    fio_rx = r"\b([А-ЯЁ][а-яё]{2,}\s+[А-ЯЁ]\.\s*[А-ЯЁ]\.?)"
    for m in re.finditer(fio_rx, s):
        fio = re.sub(r"\s+", " ", m.group(1)).strip(" ,;")
        if fio not in teachers:
            teachers.append(fio)
    s = re.sub(fio_rx, " ", s)

    for rx, _ in NOTE_PATTERNS:
        s = re.sub(r"[,;:\-\s]*" + rx + r"[,;:\-\s]*", " ", s, flags=re.I)

    s = re.sub(r"\s+", " ", s).strip(" ,.;:-–—/()")
    s = re.sub(r"^(?:(?:перед|по|к|ко|на|с|со|в|во|и|для)\s+)?(?:предмету|дисциплине|курсу|модулю)\s+", "", s, flags=re.I)
    s = re.sub(r"^(?:перед|по|к|ко|на|с|со|в|во|и|для)\s+", "", s, flags=re.I)
    s = re.sub(r"\s+(?:перед|по|к|ко|на|с|со|в|во|и|для)$", "", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip(" ,.;:-–—/()")

    if not s or re.fullmatch(r"[-—–_.()]+", s):
        s = "—"

    return s, ", ".join(teachers), ", ".join(notes)


def is_room_token(token):
    t = token.strip(" ,;.")
    if not t:
        return False
    return bool(re.match(
        r"^(\d{1,3}[а-яА-Яa-zA-Z]?(?:/\d{1,3})?|с\.?з\.?|с/з|сз|спорт\.?зал|акт\.?зал|дист\.?)$",
        t,
        re.I,
    ))


def has_col_divider(all_h_lines, y_boundary, x_min, x_max):
    col_w = x_max - x_min
    if col_w <= 10.0:
        return True
    intervals = []
    for hy, hx0, hx1 in all_h_lines:
        if abs(hy - y_boundary) <= 5.0:
            ov0 = max(hx0, x_min)
            ov1 = min(hx1, x_max)
            if ov1 > ov0:
                intervals.append((ov0, ov1))
    if not intervals:
        return False
    intervals.sort()
    merged = [intervals[0]]
    for a, b in intervals[1:]:
        if a <= merged[-1][1] + 2.0:
            merged[-1] = (merged[-1][0], max(merged[-1][1], b))
        else:
            merged.append((a, b))
    covered = sum(b - a for a, b in merged)
    return covered >= col_w * 0.45


def extract_cell_lesson(cell_words, x_max, is_merged=False):
    cell_words = sorted(cell_words, key=lambda w: (round(w["gy0"] / 4.0), w["x0"]))
    room_parts = []
    subj_parts = []
    for w in cell_words:
        txt = w["text"].strip()
        near_right = (not is_merged) and w["x0"] > (x_max - 30.0)
        if near_right and is_room_token(txt):
            room_parts.append(txt)
        else:
            subj_parts.append(txt)

    raw_subj = " ".join(subj_parts)

    # Вытаскиваем явное время (например "10:00", "14:05", "09:00")
    explicit_time = ""
    tm = re.search(r"\b(\d{1,2})\s*[:.]\s*(\d{2})\b", raw_subj)
    if tm:
        hh, mm = int(tm.group(1)), int(tm.group(2))
        if 7 <= hh <= 21 and 0 <= mm <= 59:
            explicit_time = f"{hh:02d}:{mm:02d}"
            raw_subj = (raw_subj[:tm.start()] + " " + raw_subj[tm.end():]).strip()

    if not room_parts:
        rm = re.search(r"(?:каб\.?|ауд\.?)\s*(\d{1,3}[а-яА-Яa-zA-Z]?|с\.?з\.?)", raw_subj, re.I)
        if rm:
            room_parts.append(rm.group(1))
            raw_subj = (raw_subj[:rm.start()] + " " + raw_subj[rm.end():]).strip()

    subj_clean, teacher_clean, note_clean = parse_subject_teacher_note(raw_subj)
    room_clean = " ".join(room_parts).replace(" ", "")

    if explicit_time:
        if note_clean:
            note_clean = f"{note_clean} · {explicit_time}"
        else:
            note_clean = explicit_time

    return subj_clean, room_clean, teacher_clean, note_clean, explicit_time


def parse_pdf_schedule(pdf_path):
    all_words = []
    v_lines = []
    all_h_lines = []
    page_offset_y = 0.0
    max_page_w = 0.0

    with pdfplumber.open(pdf_path) as pdf:
        first_page_text = pdf.pages[0].extract_text() or "" if pdf.pages else ""
        full_text = "\n".join((p.extract_text() or "") for p in pdf.pages)

        if not is_target_group_text(full_text):
            return None

        for page in pdf.pages:
            max_page_w = max(max_page_w, float(page.width))

            for w in page.extract_words(keep_blank_chars=False, use_text_flow=False):
                wc = dict(w)
                wc["gy0"] = float(w["top"]) + page_offset_y
                wc["gy1"] = float(w["bottom"]) + page_offset_y
                wc["x0"] = float(w["x0"])
                wc["x1"] = float(w["x1"])
                all_words.append(wc)

            for edge in getattr(page, "edges", []) or []:
                x0, x1 = float(edge["x0"]), float(edge["x1"])
                y0, y1 = float(edge["top"]) + page_offset_y, float(edge["bottom"]) + page_offset_y
                if abs(x1 - x0) <= 1.8 and (y1 - y0) >= 12.0:
                    v_lines.append(((x0 + x1) / 2.0, y0, y1))
                elif abs(y1 - y0) <= 1.8 and (x1 - x0) >= 20.0:
                    all_h_lines.append(((y0 + y1) / 2.0, x0, x1))

            page_offset_y += float(page.height) + 20.0

    ru_words = [
        w for w in all_words
        if re.search(r"РУ[-\s]?1", normalize_homoglyphs(w["text"]).upper())
    ]
    if not ru_words:
        return None
    header_y = ru_words[0]["gy0"]
    header_x = ru_words[0]["x0"]

    group_code_rx = re.compile(r"^[А-ЯЁ]{1,5}-\d")
    next_group_ys = []
    for w in all_words:
        if w["gy0"] <= header_y + 30:
            continue
        norm_t = normalize_homoglyphs(w["text"]).upper()
        if not group_code_rx.match(norm_t):
            continue
        if "РУ-1" in norm_t or "ТЭ-1" in norm_t:
            continue
        same_line_words = [
            lw for lw in all_words
            if abs(lw["gy0"] - w["gy0"]) <= 5.0
        ]
        line_text = " ".join(normalize_homoglyphs(lw["text"]).lower() for lw in same_line_words)
        is_near_header_x = abs(w["x0"] - header_x) <= 55.0
        is_group_line = ("групп" in line_text) or (len(same_line_words) <= 6 and is_near_header_x)
        if is_group_line:
            next_group_ys.append(w["gy0"])

    end_y = min(next_group_ys) if next_group_ys else page_offset_y
    block_words = [w for w in all_words if header_y + 6 <= w["gy0"] < end_y - 2]

    day_headers = []
    for idx, d_name in enumerate(DAY_RU):
        matches = [
            w for w in block_words
            if d_name in normalize_homoglyphs(w["text"]).lower() and w["gy0"] < header_y + 55
        ]
        if matches:
            m = matches[0]
            day_headers.append((m["x0"], m["x1"], m["gy0"], m["gy1"], idx, DAYS_KEYS[idx]))
    day_headers.sort(key=lambda x: x[0])

    if not day_headers:
        return None

    day_hdr_y_mid = sum((h[2] + h[3]) / 2.0 for h in day_headers) / len(day_headers)

    header_v_xs = sorted(set(
        round(vx, 1) for vx, vy0, vy1 in v_lines
        if vy0 <= day_hdr_y_mid + 4 and vy1 >= day_hdr_y_mid - 4
    ))

    time_hdr = [
        w for w in block_words
        if "время" in normalize_homoglyphs(w["text"]).lower() and w["gy0"] < header_y + 55
    ]
    fallback_left = (time_hdr[0]["x1"] + 2.0) if time_hdr else (day_headers[0][0] - 42.0)

    left_edge = fallback_left
    if header_v_xs:
        cands = [x for x in header_v_xs if fallback_left - 12.0 <= x <= day_headers[0][0] + 4.0]
        if cands:
            left_edge = max(cands)

    col_bounds = []
    for i, (x0, x1, _, _, _, d_key) in enumerate(day_headers):
        if i == 0:
            c_min = left_edge
        else:
            prev_x0, prev_x1 = day_headers[i - 1][0], day_headers[i - 1][1]
            cands = [x for x in header_v_xs if prev_x1 - 2.0 <= x <= x0 + 3.0]
            c_min = max(cands) if cands else (prev_x0 + x0) / 2.0

        if i == len(day_headers) - 1:
            cands = [x for x in header_v_xs if x > x1 + 5.0]
            c_max = min(cands) if cands else (max_page_w if max_page_w > x1 else 9999.0)
        else:
            next_x0 = day_headers[i + 1][0]
            cands = [x for x in header_v_xs if x1 - 2.0 <= x <= next_x0 + 3.0]
            c_max = max(cands) if cands else (x0 + next_x0) / 2.0

        col_bounds.append((d_key, c_min, c_max))

    time_words = [
        w for w in block_words
        if w["x0"] < left_edge + 12.0 and w["gy0"] > day_hdr_y_mid + 3.0
    ]
    time_words.sort(key=lambda w: (w["gy0"], w["x0"]))
    time_lines = []
    for w in time_words:
        if time_lines and abs(w["gy0"] - time_lines[-1][0]) <= 6.0:
            time_lines[-1][1].append(w["text"])
        else:
            time_lines.append([w["gy0"], [w["text"]]])

    pair_anchors = []
    for y_pos, tokens in time_lines:
        line_str = " ".join(tokens)
        p_num = detect_pair_from_time_line(line_str)
        if p_num is not None and not any(p[0] == p_num for p in pair_anchors):
            pair_anchors.append((p_num, y_pos))
    pair_anchors.sort(key=lambda x: x[1])

    if not pair_anchors:
        return None

    block_h_ys = sorted(set(
        round(hy, 1) for hy, hx0, hx1 in all_h_lines
        if header_y <= hy <= end_y and (hx1 - hx0) >= (max_page_w * 0.35 if max_page_w else 150.0)
    ))

    row_bounds = []
    for idx, (p_num, y_anchor) in enumerate(pair_anchors):
        if idx == 0:
            cands = [y for y in block_h_ys if day_hdr_y_mid + 2.0 <= y <= y_anchor + 2.0]
            y_min = max(cands) if cands else (y_anchor - 18.0)
        else:
            y_min = row_bounds[idx - 1][2]

        if idx + 1 < len(pair_anchors):
            next_y = pair_anchors[idx + 1][1]
            cands = [y for y in block_h_ys if y_anchor + 6.0 <= y <= next_y - 1.0]
            y_max = max(cands) if cands else (next_y - 18.0)
        else:
            cands = [y for y in block_h_ys if y_anchor + 10.0 <= y <= end_y + 2.0]
            y_max = min(cands) if cands else (end_y - 2.0)

        row_bounds.append((p_num, y_min, y_max))

    while row_bounds and row_bounds[-1][0] < 7:
        last_p, _, last_ymax = row_bounds[-1]
        if last_ymax >= end_y - 10.0:
            break
        below_words = [
            w for w in block_words
            if ((w["gy0"] + w["gy1"]) / 2.0) >= last_ymax + 2.0
            and ((w["gy0"] + w["gy1"]) / 2.0) < end_y - 2.0
            and ((w["x0"] + w["x1"]) / 2.0) >= left_edge
        ]
        if not below_words:
            break
        next_hs = [y for y in block_h_ys if last_ymax + 12.0 <= y <= end_y + 2.0]
        next_ymax = min(next_hs) if next_hs else (end_y - 2.0)
        row_bounds.append((last_p + 1, last_ymax, next_ymax))

    time_debug = [" ".join(t) for _, t in time_lines[:14]]
    print(f"[DEBUG] Время: {time_debug} | строки: {[(p, round(a,1), round(b,1)) for p, a, b in row_bounds]} | end_y={round(end_y,1)}")

    table_h_lines = [
        (hy, hx0, hx1) for hy, hx0, hx1 in all_h_lines
        if row_bounds[0][1] - 5.0 <= hy <= row_bounds[-1][2] + 5.0
    ]

    schedule = {d: [] for d in DAYS_KEYS}
    total_non_empty = 0

    for d_key, x_min, x_max in col_bounds:
        col_words = [
            w for w in block_words
            if (row_bounds[0][1] - 1.5) <= ((w["gy0"] + w["gy1"]) / 2.0) < (row_bounds[-1][2] + 1.5)
            and (x_min - 1.0) <= ((w["x0"] + w["x1"]) / 2.0) <= (x_max + 1.0)
        ]
        col_text_full = " ".join(
            w["text"] for w in sorted(col_words, key=lambda w: (round(w["gy0"] / 4.0), w["x0"]))
        )

        # Проверяем, объединён ли весь столбец (экзамены, день самоподготовки, практика)
        has_any_internal_div = any(
            has_col_divider(table_h_lines, row_bounds[i][2], x_min, x_max)
            for i in range(len(row_bounds) - 1)
        )
        is_full_col_merged = (
            len(row_bounds) > 1
            and (
                (bool(table_h_lines) and not has_any_internal_div)
                or bool(MERGED_SPECIAL_RX.search(col_text_full))
            )
        )

        if is_full_col_merged:
            subj_clean, room_clean, teacher_clean, note_clean, explicit_time = extract_cell_lesson(
                col_words, x_max, is_merged=True
            )
            all_p_nums = [r[0] for r in row_bounds]
            target_pair = closest_pair_for_time(explicit_time, all_p_nums) if explicit_time else all_p_nums[0]

            for p_num, _, _ in row_bounds:
                if p_num == target_pair and subj_clean != "—":
                    total_non_empty += 1
                    schedule[d_key].append({
                        "num": p_num,
                        "subject": subj_clean,
                        "room": room_clean,
                        "teacher": teacher_clean,
                        "note": note_clean,
                    })
                else:
                    schedule[d_key].append({
                        "num": p_num,
                        "subject": "—",
                        "room": "",
                        "teacher": "",
                        "note": "",
                    })
            continue

        # Обычный день (построчный разбор с поддержкой частичных вертикальных объединений)
        spans = []
        for i, (p_num, y_min, y_max) in enumerate(row_bounds):
            if i > 0 and table_h_lines and not has_col_divider(table_h_lines, row_bounds[i - 1][2], x_min, x_max):
                spans[-1]["pairs"].append(p_num)
                spans[-1]["y_max"] = y_max
            else:
                spans.append({"pairs": [p_num], "y_min": y_min, "y_max": y_max})

        for sp in spans:
            cell_words = [
                w for w in col_words
                if (sp["y_min"] - 1.5) <= ((w["gy0"] + w["gy1"]) / 2.0) < (sp["y_max"] + 1.5)
            ]
            is_multi = len(sp["pairs"]) > 1
            subj_clean, room_clean, teacher_clean, note_clean, explicit_time = extract_cell_lesson(
                cell_words, x_max, is_merged=is_multi
            )
            target_pair = closest_pair_for_time(explicit_time, sp["pairs"]) if (is_multi and explicit_time) else sp["pairs"][0]

            for p_num in sp["pairs"]:
                if (not is_multi or p_num == target_pair) and subj_clean != "—":
                    total_non_empty += 1
                    schedule[d_key].append({
                        "num": p_num,
                        "subject": subj_clean,
                        "room": room_clean,
                        "teacher": teacher_clean,
                        "note": note_clean,
                    })
                else:
                    schedule[d_key].append({
                        "num": p_num,
                        "subject": "—",
                        "room": "",
                        "teacher": "",
                        "note": "",
                    })

    if total_non_empty == 0:
        return None

    return {
        "days": schedule,
        "first_page_text": first_page_text,
        "full_text": full_text,
        "lesson_count": total_non_empty,
        "max_pair": max(p[0] for p in row_bounds),
    }


def apply_diff_and_collect_changes(old_days, new_days):
    changes = []
    if not isinstance(old_days, dict):
        return new_days, changes

    for d_key in DAYS_KEYS:
        old_map = {int(it["num"]): it for it in old_days.get(d_key, []) if "num" in it}
        for it in new_days.get(d_key, []):
            p_num = int(it["num"])
            prev = old_map.get(p_num)
            if not prev:
                if has_subject(it):
                    changes.append(f"{DAY_RU_SHORT[d_key]} {p_num} пара: добавлено {it['subject']}")
                continue

            old_subj = str(prev.get("subject", "—")).strip()
            new_subj = str(it.get("subject", "—")).strip()
            old_room = str(prev.get("room", "")).strip()
            new_room = str(it.get("room", "")).strip()

            if old_subj != new_subj or (has_subject(it) and old_room != new_room):
                if has_subject(it):
                    note_low = it.get("note", "").lower()
                    if "экзамен" not in note_low and "самоподготов" not in new_subj.lower():
                        existing_notes = [n.strip() for n in it.get("note", "").split(",") if n.strip()]
                        if "замена" not in [n.lower() for n in existing_notes]:
                            existing_notes.append("замена")
                            it["note"] = ", ".join(existing_notes)
                    room_str = f" (каб. {new_room})" if new_room else ""
                    changes.append(f"{DAY_RU_SHORT[d_key]} {p_num} пара: {new_subj}{room_str}")
                else:
                    changes.append(f"{DAY_RU_SHORT[d_key]} {p_num} пара: отмена ({old_subj})")

    return new_days, changes


def load_existing_archive(today):
    weeks = {}
    if not os.path.exists(OUTPUT_FILE):
        return weeks

    try:
        with open(OUTPUT_FILE, "r", encoding="utf-8") as f:
            old = json.load(f)
    except Exception:
        return weeks

    if isinstance(old.get("weeks"), dict):
        for mon_key, entry in old["weeks"].items():
            if isinstance(entry, dict) and isinstance(entry.get("days"), dict):
                weeks[mon_key] = entry

    if isinstance(old.get("days"), dict) and old.get("period"):
        mon, _, _ = resolve_week_range(old["period"], "", "", "", today)
        if mon:
            mon_key = mon.isoformat()
            if mon_key not in weeks:
                weeks[mon_key] = {
                    "period": old["period"],
                    "pdf": old.get("pdf", ""),
                    "days": old["days"],
                    "changes": old.get("changes", []),
                }

    return weeks


def has_subject(item):
    s = str(item.get("subject", "")).strip().lower()
    return bool(s) and s not in ("—", "-", "нет", "отмена")


def should_switch_to_next_week(now_msk, current_week_entry):
    wd = now_msk.weekday()
    if wd == 6:
        return True
    if wd < 5:
        return False

    now_min = now_msk.hour * 60 + now_msk.minute
    sat_lessons = (current_week_entry or {}).get("days", {}).get("sat", [])
    active_nums = [int(it["num"]) for it in sat_lessons if has_subject(it) and "num" in it]

    if not active_nums:
        return now_min >= 14 * 60

    last_end = max(PAIR_END_MIN.get(n, 18 * 60) for n in active_nums)
    return now_min >= (last_end + 15)


def pick_active_week(weeks, now_msk):
    today = now_msk.date()
    current_mon = today - timedelta(days=today.weekday())
    next_mon = current_mon + timedelta(days=7)

    cur_key = current_mon.isoformat()
    nxt_key = next_mon.isoformat()

    cur_entry = weeks.get(cur_key)
    nxt_entry = weeks.get(nxt_key)
    want_next = should_switch_to_next_week(now_msk, cur_entry)

    if want_next:
        if nxt_entry:
            return nxt_key, nxt_entry, "выходной/конец субботы → следующая неделя"
        if cur_entry:
            return cur_key, cur_entry, "следующая неделя ещё не вышла → оставляем текущую"
    else:
        if cur_entry:
            return cur_key, cur_entry, "идёт текущая учебная неделя"
        if nxt_entry:
            return nxt_key, nxt_entry, "текущая неделя отсутствует → берём следующую"

    parsed_keys = []
    for k in weeks.keys():
        try:
            parsed_keys.append((date.fromisoformat(k), k))
        except ValueError:
            pass
    if not parsed_keys:
        raise RuntimeError("Нет ни одной валидной недели расписания")

    upcoming = [(d, k) for d, k in parsed_keys if d >= current_mon]
    if upcoming:
        upcoming.sort(key=lambda x: x[0])
        k = upcoming[0][1]
        return k, weeks[k], "ближайшая будущая неделя"

    parsed_keys.sort(key=lambda x: x[0])
    k = parsed_keys[-1][1]
    return k, weeks[k], "последняя доступная неделя"


def main():
    now_msk = datetime.now(MSK)
    today = now_msk.date()
    print(f"[INFO] Время запуска (MSK): {now_msk.strftime('%Y-%m-%d %H:%M')}")

    weeks = load_existing_archive(today)
    print(f"[INFO] Загружено недель из архива: {sorted(weeks.keys())}")

    html = fetch_bytes(URL).decode("utf-8", errors="ignore")
    pdf_links = extract_pdf_links(html)
    print(f"[INFO] Найдено PDF-ссылок на странице: {len(pdf_links)}")

    parsed_any = 0
    for idx, (full_url, label) in enumerate(pdf_links):
        tmp_path = f"tmp_sched_{idx}.pdf"
        try:
            with open(tmp_path, "wb") as f:
                f.write(fetch_bytes(full_url))

            parsed = parse_pdf_schedule(tmp_path)
            if not parsed:
                continue

            mon, start_d, end_d = resolve_week_range(
                parsed["first_page_text"][:2000],
                parsed["full_text"],
                label,
                full_url,
                today,
            )
            if not mon:
                print(f"[WARN] Пропущен PDF без определяемой даты: {full_url}")
                continue

            mon_key = mon.isoformat()
            period_title = f"с {start_d.strftime('%d.%m.%Y')} по {end_d.strftime('%d.%m.%Y')}"

            old_entry = weeks.get(mon_key)
            new_days = parsed["days"]
            changes = []
            if old_entry and old_entry.get("days"):
                new_days, changes = apply_diff_and_collect_changes(old_entry["days"], new_days)
                if not changes:
                    changes = old_entry.get("changes", [])

            weeks[mon_key] = {
                "period": period_title,
                "pdf": full_url,
                "days": new_days,
                "changes": changes[-10:],
            }
            parsed_any += 1
            print(f"[OK] Неделя {mon_key} ({period_title}), пар: {parsed['lesson_count']}, макс. пара: {parsed['max_pair']}, замен: {len(changes)}")
        except Exception as e:
            print(f"[WARN] Ошибка обработки {full_url}: {e}")
        finally:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass

    if not weeks:
        raise RuntimeError("Не удалось получить ни одного валидного расписания для РУ-1 / ТЭ-1")

    sorted_keys = sorted(weeks.keys())
    if len(sorted_keys) > 4:
        for old_k in sorted_keys[:-4]:
            del weeks[old_k]

    active_key, active_entry, reason = pick_active_week(weeks, now_msk)
    print(f"[INFO] Активная неделя: {active_key} ({active_entry['period']}) — {reason}")

    out_payload = {
        "period": active_entry["period"],
        "pdf": active_entry.get("pdf", ""),
        "active_week": active_key,
        "updated_at": now_msk.isoformat(timespec="seconds"),
        "changes": active_entry.get("changes", []),
        "days": active_entry["days"],
        "weeks": weeks,
    }

    tmp_out = OUTPUT_FILE + ".tmp"
    with open(tmp_out, "w", encoding="utf-8") as f:
        json.dump(out_payload, f, ensure_ascii=False, indent=2)
    os.replace(tmp_out, OUTPUT_FILE)
    print(f"[DONE] Файл {OUTPUT_FILE} обновлён (новых PDF: {parsed_any}).")


if __name__ == "__main__":
    main()
