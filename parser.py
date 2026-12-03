import json, re, urllib.request, ssl
import pdfplumber

URL = "https://www.ktmops.ru/students/raspisanie/"
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
html = urllib.request.urlopen(req, context=ctx).read().decode("utf-8", errors="ignore")

# Ищем все ссылки на PDF с изменениями/расписанием и берем самую свежую (нижнюю)
pdfs = re.findall(r'href=["\'](/upload/medialibrary/[^"\']+\.pdf)["\']', html, re.I)
if not pdfs:
    raise RuntimeError("PDF не найден на странице")

pdf_url = "https://www.ktmops.ru" + pdfs[-1]
urllib.request.urlretrieve(pdf_url, "latest.pdf")

days_keys = ["mon", "tue", "wed", "thu", "fri", "sat"]
schedule = {d: [] for d in days_keys}
period_title = ""

with pdfplumber.open("latest.pdf") as pdf:
    for page in pdf.pages:
        text = page.extract_text() or ""
        m = re.search(r"с\s+\d{2}\.\d{2}\.\d{4}\s+по\s+\d{2}\.\d{2}\.\d{4}", text)
        if m and not period_title:
            period_title = m.group(0)

        for table in page.extract_tables():
            in_target = False
            for row in table:
                cells = [re.sub(r"\s+", " ", (c or "")).strip() for c in row]
                row_str = " ".join(cells)

                # Находим заголовок нашей группы
                if "РУ-1" in row_str and "ТЭ-1" in row_str:
                    in_target = True
                    continue

                if in_target:
                    if "Пара" in cells[:2]:
                        continue
                    # Если пошла следующая группа — выходим
                    if any(re.search(r"[А-ЯЁ]{2,}-\d", c) for c in cells if len(c) < 35) and not (cells[0].isdigit()):
                        in_target = False
                        break

                    if cells and cells[0] in ["1", "2", "3", "4", "5", "6"]:
                        pair_num = int(cells[0])
                        # Столбцы дней идут парами: (предмет, кабинет) начиная с индекса 2
                        for d_idx, d_key in enumerate(days_keys):
                            subj_idx = 2 + d_idx * 2
                            room_idx = subj_idx + 1
                            subj = cells[subj_idx] if subj_idx < len(cells) else ""
                            room = cells[room_idx] if room_idx < len(cells) else ""
                            # Убираем ФИО преподавателя в скобках для компактности в виджете
                            clean_subj = re.sub(r"\([^)]+\)", "", subj).strip()
                            schedule[d_key].append({
                                "num": pair_num,
                                "subject": clean_subj or "—",
                                "room": room
                            })

with open("schedule.json", "w", encoding="utf-8") as f:
    json.dump({"period": period_title, "pdf": pdf_url, "days": schedule}, f, ensure_ascii=False, indent=2)
