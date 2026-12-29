import re
import time
from urllib.parse import quote
import requests
from langdetect import detect, DetectorFactory

DetectorFactory.seed = 0

LANGUAGES = [
    {"name": "English", "native": "English", "code": "en", "rtl": False, "region": "Europe"},
    {"name": "Arabic", "native": "العربية", "code": "ar", "rtl": True, "region": "Middle East"},
    {"name": "Urdu", "native": "اردو", "code": "ur", "rtl": True, "region": "South Asia"},
    {"name": "Bengali", "native": "বাংলা", "code": "bn", "rtl": False, "region": "South Asia"},
    {"name": "Hindi", "native": "हिन्दी", "code": "hi", "rtl": False, "region": "South Asia"},
    {"name": "Spanish", "native": "Español", "code": "es", "rtl": False, "region": "Europe"},
    {"name": "French", "native": "Français", "code": "fr", "rtl": False, "region": "Europe"},
    {"name": "German", "native": "Deutsch", "code": "de", "rtl": False, "region": "Europe"},
    {"name": "Japanese", "native": "日本語", "code": "ja", "rtl": False, "region": "East Asia"},
    {"name": "Korean", "native": "한국어", "code": "ko", "rtl": False, "region": "East Asia"},
    {"name": "Chinese (Simplified)", "native": "简体中文", "code": "zh-CN", "rtl": False, "region": "East Asia"},
    {"name": "Chinese (Traditional)", "native": "繁體中文", "code": "zh-TW", "rtl": False, "region": "East Asia"},
    {"name": "Italian", "native": "Italiano", "code": "it", "rtl": False, "region": "Europe"},
    {"name": "Portuguese", "native": "Português", "code": "pt", "rtl": False, "region": "Europe"},
    {"name": "Russian", "native": "Русский", "code": "ru", "rtl": False, "region": "Europe"},
    {"name": "Turkish", "native": "Türkçe", "code": "tr", "rtl": False, "region": "Middle East"},
    {"name": "Persian", "native": "فارسی", "code": "fa", "rtl": True, "region": "Middle East"},
    {"name": "Hebrew", "native": "עברית", "code": "he", "rtl": True, "region": "Middle East"},
    {"name": "Tamil", "native": "தமிழ்", "code": "ta", "rtl": False, "region": "South Asia"},
    {"name": "Telugu", "native": "తెలుగు", "code": "te", "rtl": False, "region": "South Asia"},
    {"name": "Marathi", "native": "मराठी", "code": "mr", "rtl": False, "region": "South Asia"},
    {"name": "Gujarati", "native": "ગુજરાતી", "code": "gu", "rtl": False, "region": "South Asia"},
    {"name": "Punjabi", "native": "ਪੰਜਾਬੀ", "code": "pa", "rtl": False, "region": "South Asia"},
    {"name": "Malayalam", "native": "മലയാളം", "code": "ml", "rtl": False, "region": "South Asia"},
    {"name": "Kannada", "native": "ಕನ್ನಡ", "code": "kn", "rtl": False, "region": "South Asia"},
    {"name": "Indonesian", "native": "Bahasa Indonesia", "code": "id", "rtl": False, "region": "Southeast Asia"},
    {"name": "Vietnamese", "native": "Tiếng Việt", "code": "vi", "rtl": False, "region": "Southeast Asia"},
    {"name": "Thai", "native": "ไทย", "code": "th", "rtl": False, "region": "Southeast Asia"},
    {"name": "Malay", "native": "Bahasa Melayu", "code": "ms", "rtl": False, "region": "Southeast Asia"},
    {"name": "Dutch", "native": "Nederlands", "code": "nl", "rtl": False, "region": "Europe"},
    {"name": "Polish", "native": "Polski", "code": "pl", "rtl": False, "region": "Europe"},
    {"name": "Swedish", "native": "Svenska", "code": "sv", "rtl": False, "region": "Europe"},
    {"name": "Greek", "native": "Ελληνικά", "code": "el", "rtl": False, "region": "Europe"},
    {"name": "Ukrainian", "native": "Українська", "code": "uk", "rtl": False, "region": "Europe"},
    {"name": "Swahili", "native": "Kiswahili", "code": "sw", "rtl": False, "region": "Africa"},
]

CODE_TO_LANG = {item["code"].lower(): item for item in LANGUAGES}
RTL_CODES = {item["code"].lower() for item in LANGUAGES if item["rtl"]}

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/125.0.0.0 Safari/537.36"
    )
}

FORMAL_RULES = [
    (r"\bcan't\b", "cannot"),
    (r"\bwon't\b", "will not"),
    (r"\bdon't\b", "do not"),
    (r"\bdoesn't\b", "does not"),
    (r"\bdidn't\b", "did not"),
    (r"\bisn't\b", "is not"),
    (r"\baren't\b", "are not"),
    (r"\bi'm\b", "I am"),
    (r"\byou're\b", "you are"),
    (r"\bwe're\b", "we are"),
    (r"\bthey're\b", "they are"),
    (r"\blet's\b", "let us"),
    (r"\bgonna\b", "going to"),
    (r"\bwanna\b", "would like to"),
    (r"\bgotta\b", "must"),
    (r"\bcan you\b", "would you kindly"),
    (r"\bcould you\b", "would you kindly"),
    (r"\bi want\b", "I would like"),
    (r"\bi need\b", "I require"),
    (r"\bsorry\b", "I apologize"),
    (r"\bhey\b", "Greetings"),
    (r"\bhi\b", "Hello"),
    (r"\bthanks a lot\b", "thank you very much"),
    (r"\bthanks\b", "thank you kindly"),
    (r"\bthx\b", "thank you"),
    (r"\bpls\b", "please"),
    (r"\bokay\b|\bok\b", "certainly"),
    (r"\bawesome\b|\bcool\b", "excellent"),
    (r"\bget\b", "obtain"),
    (r"\btell me\b", "kindly inform me"),
    (r"\bgive me\b", "please provide me with"),
    (r"\bhow are you\b", "how do you do"),
]

CASUAL_RULES = [
    (r"\bcannot\b", "can't"),
    (r"\bwill not\b", "won't"),
    (r"\bdo not\b", "don't"),
    (r"\bdoes not\b", "doesn't"),
    (r"\bI am\b", "I'm"),
    (r"\byou are\b", "you're"),
    (r"\bwe are\b", "we're"),
    (r"\bwould you kindly\b", "can you"),
    (r"\bI would like to\b", "I want to"),
    (r"\bI would like\b", "I want"),
    (r"\bI require\b", "I need"),
    (r"\bI apologize\b", "sorry"),
    (r"\bthank you very much\b", "thanks a lot"),
    (r"\bthank you kindly\b", "thanks"),
    (r"\bthank you\b", "thanks"),
    (r"\bGreetings\b", "Hey"),
    (r"\bHello\b", "Hi"),
    (r"\bgood morning\b", "morning"),
    (r"\bexcellent\b", "great"),
    (r"\bcertainly\b", "sure"),
    (r"\bplease provide me with\b", "give me"),
    (r"\bkindly inform me\b", "tell me"),
]

# Post-translation pronoun/register adjustments for key target languages
TARGET_REGISTER_POST = {
    "formal": {
        "es": [(r"\btú\b", "usted"), (r"\bHola\b", "Buenos días"), (r"\bGracias\b", "Muchas gracias")],
        "fr": [(r"\bSalut\b", "Bonjour"), (r"\bMerci\b", "Je vous remercie")],
        "de": [(r"\bHallo\b", "Guten Tag"), (r"\bDanke\b", "Vielen Dank")],
        "bn": [(r"\bতুমি\b", "আপনি"), (r"\bতোমার\b", "আপনার"), (r"\bতোমাকে\b", "আপনাকে")],
        "hi": [(r"\bतुम\b", "आप"), (r"\bतुम्हारा\b", "आपका"), (r"\bतुम्हें\b", "आपको")],
        "ur": [(r"\bتم\b", "آپ"), (r"\bتمہارا\b", "آپ کا")],
    },
    "casual": {
        "es": [(r"\busted\b", "tú"), (r"\bBuenos días\b", "Hola")],
        "fr": [(r"\bJe vous remercie\b", "Merci")],
        "de": [(r"\bGuten Tag\b", "Hallo")],
        "bn": [(r"\bআপনি\b", "তুমি"), (r"\bআপনার\b", "তোমার"), (r"\bআপনাকে\b", "তোমাকে")],
        "hi": [(r"\bआपका\b", "तुम्हारा"), (r"\bआपको\b", "तुम्हें")],
        "ur": [(r"\bآپ کا\b", "تمہارا")],
    },
}


def get_language_name(code: str) -> str:
    if not code:
        return "Unknown"
    clean = code.strip().lower()
    if clean in CODE_TO_LANG:
        return CODE_TO_LANG[clean]["name"]
    base = clean.split("-")[0]
    if base in CODE_TO_LANG:
        return CODE_TO_LANG[base]["name"]
    return code.upper()


def detect_language_offline(text: str) -> str:
    try:
        return detect(text)
    except Exception:
        return "en"


def apply_source_tone(text: str, tone: str, src_code: str) -> str:
    if tone not in {"formal", "casual"}:
        return text
    is_english = src_code == "en" or (src_code == "auto" and detect_language_offline(text) == "en")
    if not is_english:
        return text

    adapted = text
    rules = FORMAL_RULES if tone == "formal" else CASUAL_RULES
    for pattern, repl in rules:
        adapted = re.sub(pattern, repl, adapted, flags=re.IGNORECASE)
    return adapted


def apply_target_tone(text: str, tone: str, tgt_code: str) -> str:
    rules = TARGET_REGISTER_POST.get(tone, {}).get(tgt_code.split("-")[0].lower(), [])
    result = text
    for pattern, repl in rules:
        result = re.sub(pattern, repl, result)
    return result


def chunk_text(text: str, max_chars: int = 1400) -> list[str]:
    text = text.strip()
    if len(text) <= max_chars:
        return [text]

    chunks = []
    paragraphs = text.split("\n")
    current = ""

    for para in paragraphs:
        if len(current) + len(para) + 1 <= max_chars:
            current = f"{current}\n{para}".strip()
        else:
            if current:
                chunks.append(current)
            if len(para) <= max_chars:
                current = para
            else:
                sentences = re.split(r"(?<=[.!?।؟])\s+", para)
                buf = ""
                for sent in sentences:
                    if len(buf) + len(sent) + 1 <= max_chars:
                        buf = f"{buf} {sent}".strip()
                    else:
                        if buf:
                            chunks.append(buf)
                        buf = sent[:max_chars]
                current = buf
    if current:
        chunks.append(current)
    return chunks


def _translate_google_gtx(text: str, src: str, tgt: str) -> dict:
    url = "https://translate.googleapis.com/translate_a/single"
    params = [
        ("client", "gtx"),
        ("sl", src),
        ("tl", tgt),
        ("dt", "t"),
        ("dt", "rm"),
        ("dt", "at"),
        ("dt", "bd"),
        ("q", text),
    ]
    resp = requests.get(url, params=params, headers=HEADERS, timeout=10)
    resp.raise_for_status()
    data = resp.json()

    translated_parts = []
    translit_parts = []

    if data and isinstance(data[0], list):
        for seg in data[0]:
            if seg and len(seg) > 0 and isinstance(seg[0], str):
                translated_parts.append(seg[0])
            if seg and len(seg) >= 3 and isinstance(seg[2], str) and seg[2].strip():
                translit_parts.append(seg[2].strip())

    translated = "".join(translated_parts).strip()
    if not translated:
        raise ValueError("Empty translation returned by Google Neural.")

    dictionary = []
    if len(data) > 1 and isinstance(data[1], list):
        for entry in data[1][:3]:
            if isinstance(entry, list) and len(entry) >= 2:
                pos = entry[0] if isinstance(entry[0], str) else ""
                terms = []
                if len(entry) > 2 and isinstance(entry[2], list):
                    for term_row in entry[2][:4]:
                        if isinstance(term_row, list) and len(term_row) >= 2:
                            word = term_row[0]
                            back = term_row[1][:3] if isinstance(term_row[1], list) else []
                            terms.append({"word": word, "back": back})
                elif isinstance(entry[1], list):
                    for word in entry[1][:4]:
                        terms.append({"word": word, "back": []})
                if terms:
                    dictionary.append({"pos": pos, "terms": terms})

    alternatives = []
    if len(data) > 5 and isinstance(data[5], list):
        seen = {translated.lower()}
        for block in data[5]:
            if isinstance(block, list) and len(block) > 2 and isinstance(block[2], list):
                for alt in block[2]:
                    if isinstance(alt, list) and len(alt) > 0 and isinstance(alt[0], str):
                        cand = alt[0].strip()
                        if cand and cand.lower() not in seen:
                            seen.add(cand.lower())
                            alternatives.append(cand)
            if len(alternatives) >= 4:
                break

    detected_code = data[2] if len(data) > 2 and isinstance(data[2], str) else src

    return {
        "translated_text": translated,
        "transliteration": " ".join(translit_parts).strip(),
        "detected_code": detected_code,
        "alternatives": alternatives[:4],
        "dictionary": dictionary,
        "engine": "Google Neural",
    }


def _translate_mymemory(text: str, src: str, tgt: str) -> dict:
    detected = detect_language_offline(text) if src == "auto" else src
    if detected.lower() == tgt.lower():
        return {
            "translated_text": text,
            "transliteration": "",
            "detected_code": detected,
            "alternatives": [],
            "dictionary": [],
            "engine": "MyMemory",
        }

    url = "https://api.mymemory.translated.net/get"
    params = {"q": text[:490], "langpair": f"{detected}|{tgt}"}
    resp = requests.get(url, params=params, headers=HEADERS, timeout=10)
    resp.raise_for_status()
    data = resp.json()

    if data.get("responseStatus") != 200:
        raise ValueError(data.get("responseDetails", "MyMemory API error"))

    translated = data.get("responseData", {}).get("translatedText", "").strip()
    if not translated:
        raise ValueError("Empty translation returned by MyMemory.")

    alternatives = []
    seen = {translated.lower()}
    for match in data.get("matches", [])[:5]:
        cand = (match.get("translation") or "").strip()
        if cand and cand.lower() not in seen:
            seen.add(cand.lower())
            alternatives.append(cand)

    return {
        "translated_text": translated,
        "transliteration": "",
        "detected_code": detected,
        "alternatives": alternatives[:4],
        "dictionary": [],
        "engine": "MyMemory",
    }


def _translate_lingva(text: str, src: str, tgt: str) -> dict:
    instances = [
        "https://lingva.ml/api/v1",
        "https://lingva.thedaviddoe.com/api/v1",
    ]
    encoded = quote(text, safe="")
    last_err = None

    for base in instances:
        try:
            url = f"{base}/{src}/{tgt}/{encoded}"
            resp = requests.get(url, headers=HEADERS, timeout=10)
            resp.raise_for_status()
            data = resp.json()
            translated = data.get("translation", "").strip()
            if translated:
                detected = (
                    data.get("info", {}).get("detectedSource")
                    or (detect_language_offline(text) if src == "auto" else src)
                )
                return {
                    "translated_text": translated,
                    "transliteration": "",
                    "detected_code": detected,
                    "alternatives": [],
                    "dictionary": [],
                    "engine": "Lingva",
                }
        except Exception as err:
            last_err = err
    raise RuntimeError(f"Lingva failed: {last_err}")


def translate_text(
    text: str,
    src_code: str = "auto",
    tgt_code: str = "en",
    preferred_engine: str = "auto",
    tone: str = "standard",
) -> dict:
    start = time.perf_counter()
    clean_text = text.strip()
    if not clean_text:
        raise ValueError("Input text cannot be empty.")

    processed_text = apply_source_tone(clean_text, tone, src_code)

    engine_map = {
        "google": [_translate_google_gtx],
        "mymemory": [_translate_mymemory],
        "lingva": [_translate_lingva],
        "auto": [_translate_google_gtx, _translate_mymemory, _translate_lingva],
    }
    pipeline = engine_map.get(preferred_engine, engine_map["auto"])
    chunks = chunk_text(processed_text, max_chars=450 if preferred_engine == "mymemory" else 1400)

    all_translated = []
    all_translit = []
    alternatives = []
    dictionary = []
    detected_code = src_code
    used_engine = ""

    for idx, chunk in enumerate(chunks):
        chunk_result = None
        errors = []
        for fn in pipeline:
            try:
                chunk_result = fn(chunk, src_code, tgt_code)
                break
            except Exception as err:
                errors.append(f"{fn.__name__}: {err}")

        if not chunk_result:
            raise RuntimeError(f"All translation engines unavailable: {' | '.join(errors)}")

        out_chunk = apply_target_tone(chunk_result["translated_text"], tone, tgt_code)
        all_translated.append(out_chunk)
        if chunk_result.get("transliteration"):
            all_translit.append(chunk_result["transliteration"])
        if idx == 0:
            used_engine = chunk_result["engine"]
            detected_code = chunk_result["detected_code"]
            if len(chunks) == 1:
                alternatives = chunk_result.get("alternatives", [])
                dictionary = chunk_result.get("dictionary", [])

    elapsed_ms = int((time.perf_counter() - start) * 1000)
    return {
        "translated_text": "\n".join(all_translated),
        "transliteration": " ".join(all_translit),
        "detected_code": detected_code,
        "detected_name": get_language_name(detected_code),
        "target_code": tgt_code,
        "target_name": get_language_name(tgt_code),
        "tone": tone,
        "alternatives": alternatives,
        "dictionary": dictionary,
        "engine": used_engine,
        "latency_ms": elapsed_ms,
        "is_rtl": tgt_code.lower() in RTL_CODES,
    }


def lookup_word(word: str, src_code: str, tgt_code: str, preferred_engine: str = "auto") -> dict:
    cleaned = re.sub(
        r"^[^\w\u0600-\u06FF\u0900-\u0DFF\u3040-\u9FFF]+|[^\w\u0600-\u06FF\u0900-\u0DFF\u3040-\u9FFF]+$",
        "",
        word.strip(),
    )
    if not cleaned:
        cleaned = word.strip()
    result = translate_text(cleaned, src_code=src_code, tgt_code=tgt_code, preferred_engine=preferred_engine)
    roman = ""
    try:
        self_info = _translate_google_gtx(cleaned, src_code, src_code)
        roman = self_info.get("transliteration", "")
    except Exception:
        roman = ""
    return {
        "word": cleaned,
        "meaning": result["translated_text"],
        "pronunciation": roman or result.get("transliteration", ""),
        "dictionary": result.get("dictionary", []),
        "alternatives": result.get("alternatives", []),
        "source_code": src_code,
        "target_code": tgt_code,
    }