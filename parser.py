import json, re, urllib.request, ssl
from datetime import datetime
import pdfplumber

URL = "https://www.ktmops.ru/students/raspisanie/"
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
html = urllib.request.urlopen(req, context=ctx).read().decode("utf-8", errors="ignore")

# Собираем все уникальные ссылки на PDF на странице
raw_pdfs = re.findall(r'href=["\'](/upload/medialibrary/[^"\']+\.pdf)["\']', html, re.I)
pdfs = list(dict.fromkeys(raw_pdfs))
if not pdfs:
    raise RuntimeError("PDF не найден на странице")

TIME_TO_PAIR = {
    "9:00": 1, "09:00": 1,
    "10:35": 2,
    "12:30": 3,
    "14:05": 4,
    "15:40": 5,
    "17:05": 6,
    "18:30": 7,
}

def extract_dates(text):
    found = []
    for d_str in re.findall(r"\b(\d{2}\.\d{2}\.\d{4})\b", text):
        try:
            found.append(datetime.strptime(d_str, "%d.%m.%Y").date())
        except ValueError:
            pass
    return sorted(set(found))

# Проверяем все PDF и выбираем самый свежий файл с расписанием для РУ-1 / ТЭ-1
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
            max_date = max(dates) if dates else datetime(2000, 1, 1).date()
            candidates.append((max_date, idx, full_url, tmp_name, dates))
    except Exception:
        continue

if not candidates:
    raise RuntimeError("Не найден PDF с расписанием для РУ-1 / ТЭ-1")

# Берём PDF с самой свежей датой (при равенстве — последний на странице)
candidates.sort(key=lambda x: (x[0], x[1]))
best_max_date, _, pdf_url, best_pdf_path, best_dates = candidates[-1]

days_keys = ["mon", "tue", "wed", "thu", "fri", "sat"]
schedule = {d: [] for d in days_keys}
period_title = ""
if len(best_dates) >= 2:
    period_title = f"с {best_dates[0].strftime('%d.%m.%Y')} по {best_dates[-1].strftime('%d.%m.%Y')}"

def detect_pair_num(first_cell):
    c = first_cell.strip()
    if c in ["1", "2", "3", "4", "5", "6", "7"]:
        return int(c)
    for t_str, p_num in TIME_TO_PAIR.items():
        if c.startswith(t_str):
            return p_num
    return None

def clean_subject(raw):
    if not raw:
        return "—"
    # Убираем ФИО в скобках и пометки вроде ", семестровая"
    s = re.sub(r"\([^)]*\)", "", raw)
    s = re.sub(r",\s*семестровая", "", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip(" ,.-")
    return s if s else "—"

with pdfplumber.open(best_pdf_path) as pdf:
    for page in pdf.pages:
        for table in page.extract_tables():
            in_target = False
            num_days = 5  # по умолчанию пн-пт

            for row in table:
                cells = [re.sub(r"\s+", " ", (c or "")).strip() for c in row]
                row_str = " ".join(cells)

                # Находим заголовок нашей группы
                if "РУ-1" in row_str and "ТЭ-1" in row_str:
                    in_target = True
                    continue

                if in_target:
                    # Строка с датами/днями недели ("Время | 07.12.2026 (понедельник) | ...")
                    if "Время" in cells[:2] or "Пара" in cells[:2]:
                        if "суббота" in row_str.lower():
                            num_days = 6
                        else:
                            num_days = 5
                        continue

                    # Если пошла следующая группа — выходим
                    pair_num = detect_pair_num(cells[0]) if cells else None
                    if pair_num is None and any(re.search(r"[А-ЯЁ]{2,}-\d", c) for c in cells if len(c) < 35):
                        in_target = False
                        break

                    if pair_num is not None:
                        # В новой таблице первый столбец "Время" занимает 1 ячейку, далее пары (предмет, кабинет)
                        # В старой таблице "Пара | Время" занимали 2 ячейки
                        start_col = 2 if (len(cells) > 1 and re.match(r"^\d{1,2}[:.]\d{2}", cells[1])) else 1

                        for d_idx in range(num_days):
                            d_key = days_keys[d_idx]
                            subj_idx = start_col + d_idx * 2
                            room_idx = subj_idx + 1
                            subj = cells[subj_idx] if subj_idx < len(cells) else ""
                            room = cells[room_idx] if room_idx < len(cells) else ""

                            # Не дублируем пару, если таблица разбилась на 2 страницы
                            if not any(x["num"] == pair_num for x in schedule[d_key]):
                                schedule[d_key].append({
                                    "num": pair_num,
                                    "subject": clean_subject(subj),
                                    "room": room.strip()
                                })

with open("schedule.json", "w", encoding="utf-8") as f:
    json.dump({"period": period_title, "pdf": pdf_url, "days": schedule}, f, ensure_ascii=False, indent=2)
