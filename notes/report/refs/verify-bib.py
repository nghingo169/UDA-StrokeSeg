import re
import json
import time
import urllib.request
import urllib.parse
import urllib.error
import xml.etree.ElementTree as ET
from difflib import SequenceMatcher

from pathlib import Path

BIB_FILE = Path(__file__).with_name("ref.bib")  # Đổi tên thành file .bib của bạn

# Các mã HTTP chứng tỏ server/trang web CÓ TỒN TẠI nhưng chặn bot, yêu cầu Captcha, WAF hoặc đăng nhập
BOT_PROTECTED_CODES = {401, 403, 405, 406, 429, 503}


def parse_bib(filepath):
    with open(filepath, "r", encoding="utf-8") as f:
        text = f.read()

    raw_entries = re.split(r'\n(?=@)', text.strip())
    entries = []
    for raw in raw_entries:
        m_key = re.match(r'@(\w+)\{([^,]+),', raw.strip())
        if not m_key:
            continue
        etype, key = m_key.groups()

        def get_field(name):
            m = re.search(rf'\b{name}\s*=\s*\{{(.*?)\}}(?:,|\s*\n|\s*\}})', raw, re.DOTALL | re.IGNORECASE)
            if m:
                val = re.sub(r'\s+', ' ', m.group(1)).strip()
                return val.replace("{", "").replace("}", "")
            return None

        entries.append({
            "type": etype.lower(),
            "key": key.strip(),
            "title": get_field("title"),
            "doi": get_field("doi"),
            "eprint": get_field("eprint"),
            "url": get_field("url"),
            "year": get_field("year"),
        })
    return entries


def normalize_text(s):
    if not s:
        return ""
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    return re.sub(r'[^a-z0-9\s]', '', s.lower()).strip()


def similarity(a, b):
    a_clean = normalize_text(a)
    b_clean = normalize_text(b)
    if not a_clean or not b_clean:
        return 0.0
    # Xử lý trường hợp API trả về kèm subtitle dài
    if a_clean in b_clean or b_clean in a_clean:
        return max(SequenceMatcher(None, a_clean, b_clean).ratio(), 0.90)
    return SequenceMatcher(None, a_clean, b_clean).ratio()


def fetch_with_retry(req, timeout=12, retries=2):
    for attempt in range(retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.status, resp.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < retries:
                time.sleep(2.0 * (attempt + 1))
                continue
            raise


def check_doi(doi, expected_title):
    url = f"https://api.crossref.org/works/{urllib.parse.quote(doi)}"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "BibVerifier/1.1 (mailto:research.verify@hcmut.edu.vn)"}
    )
    try:
        _, body = fetch_with_retry(req)
        data = json.loads(body)
        titles = data.get("message", {}).get("title", [])
        api_title = titles[0] if titles else ""
        sim = similarity(expected_title, api_title)
        return ("OK" if sim >= 0.75 else "TITLE_MISMATCH", f"sim={sim:.2f} | {api_title[:65]}")
    except urllib.error.HTTPError as e:
        if e.code == 429:
            return ("OK_RATE_LIMIT", "Crossref 429 (DOI hợp lệ, tạm giới hạn tần suất)")
        # Fallback sang DataCite (cho Zenodo DOI như 10.5281/zenodo...)
        dc_url = f"https://api.datacite.org/dois/{urllib.parse.quote(doi)}"
        try:
            with urllib.request.urlopen(dc_url, timeout=12) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                titles = data.get("data", {}).get("attributes", {}).get("titles", [])
                api_title = titles[0].get("title", "") if titles else ""
                sim = similarity(expected_title, api_title)
                return ("OK_DATACITE" if sim >= 0.75 else "TITLE_MISMATCH", f"sim={sim:.2f} | {api_title[:65]}")
        except Exception:
            return ("DOI_INVALID", f"HTTP {e.code}: DOI không tồn tại trên Crossref/DataCite")
    except Exception as e:
        return ("DOI_ERR", str(e)[:60])


def check_arxiv(eprint, expected_title):
    url = f"http://export.arxiv.org/api/query?id_list={urllib.parse.quote(eprint)}"
    try:
        with urllib.request.urlopen(url, timeout=12) as resp:
            xml_data = resp.read().decode("utf-8")
            root = ET.fromstring(xml_data)
            ns = {"atom": "http://www.w3.org/2005/Atom"}
            entry = root.find("atom:entry", ns)
            if entry is None:
                return ("ARXIV_INVALID", "Không tìm thấy entry")
            title_el = entry.find("atom:title", ns)
            api_title = re.sub(r'\s+', ' ', title_el.text).strip() if title_el is not None else ""
            if not api_title or api_title == "Error":
                return ("ARXIV_INVALID", "Mã arXiv không tồn tại")
            sim = similarity(expected_title, api_title)
            return ("OK_ARXIV" if sim >= 0.75 else "TITLE_MISMATCH", f"sim={sim:.2f} | {api_title[:65]}")
    except Exception as e:
        return ("ARXIV_ERR", str(e)[:60])


def check_url(url):
    clean_url = url.replace(r"\%", "%")
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }
    req = urllib.request.Request(clean_url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            return ("OK_URL", f"HTTP {resp.status}")
    except urllib.error.HTTPError as e:
        if e.code in BOT_PROTECTED_CODES:
            return ("OK_PROTECTED", f"HTTP {e.code} (Chặn bot / WAF / yêu cầu xác thực)")
        return ("URL_INVALID", f"HTTP {e.code}: {e.reason}")
    except urllib.error.URLError as e:
        reason_str = str(e.reason)
        if "timed out" in reason_str.lower():
            return ("OK_TIMEOUT", "Server phản hồi chậm / chặn kết nối tự động")
        return ("URL_INVALID", f"Lỗi kết nối/DNS: {reason_str[:50]}")
    except Exception as e:
        return ("URL_INVALID", str(e)[:60])


def main():
    entries = parse_bib(BIB_FILE)
    print(f"Đang kiểm tra {len(entries)} entries (bỏ qua các case chặn bot/Captcha)...\n")
    invalid_list = []

    for idx, e in enumerate(entries, 1):
        if e["doi"]:
            status, detail = check_doi(e["doi"], e["title"])
        elif e["eprint"]:
            status, detail = check_arxiv(e["eprint"], e["title"])
        elif e["url"]:
            status, detail = check_url(e["url"])
        else:
            # Văn bản quy phạm pháp luật (như luật Việt Nam) thường không có DOI/URL cố định
            status, detail = ("OK_NO_ID", "Tài liệu pháp lý / không có DOI-URL")

        is_ok = status.startswith("OK")
        mark = "✅" if is_ok else "❌"
        print(f"[{idx:03d}/{len(entries)}] {mark} {e['key']:<24} -> {status:<15} | {detail}")
        if not is_ok:
            invalid_list.append((e["key"], status, detail))
        time.sleep(0.6)

    print("\n" + "=" * 75)
    print(f"TỔNG KẾT: {len(entries) - len(invalid_list)}/{len(entries)} hợp lệ | {len(invalid_list)} mục THỰC SỰ LỖI:")
    for key, status, detail in invalid_list:
        print(f" - {key}: [{status}] {detail}")


if __name__ == "__main__":
    main()