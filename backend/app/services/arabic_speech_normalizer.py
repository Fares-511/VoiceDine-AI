"""Arabic Speech & Text Normalizer Facade.

- Delegates pre-TTS speech normalization (`normalize_for_tts`, `normalize_arabic_speech`,
  `normalize_msa_speech`, `sanitize_spoken_text`, `number_to_msa_words`,
  `price_to_msa_words`) to `tts_normalizer.py`.
- Preserves backward-compatible aliases (`number_to_egyptian_words`,
  `price_to_egyptian_words`, `time_to_egyptian_words`).
- Provides `normalize_arabic_text` for fuzzy Arabic/English menu matching and
  `normalize_stt_transcript` for post-STT Egyptian restaurant & street phonetic repair.
"""
from __future__ import annotations

import re

from app.services.tts_normalizer import (
    apply_light_egyptian_tashkeel,
    normalize_egyptian_speech,
    normalize_for_tts,
    normalize_msa_speech as normalize_arabic_speech,
    normalize_msa_speech,
    number_to_egyptian_words,
    number_to_msa_words,
    price_to_egyptian_words,
    price_to_msa_words,
    sanitize_spoken_text as _base_sanitize_spoken_text,
    time_to_egyptian_words,
    time_to_msa_words,
)

__all__ = [
    "apply_light_egyptian_tashkeel",
    "normalize_arabic_speech",
    "normalize_arabic_text",
    "normalize_egyptian_speech",
    "normalize_for_tts",
    "normalize_msa_speech",
    "normalize_stt_transcript",
    "number_to_egyptian_words",
    "number_to_msa_words",
    "price_to_egyptian_words",
    "price_to_msa_words",
    "sanitize_spoken_text",
    "time_to_egyptian_words",
    "time_to_msa_words",
    "validate_item_special_instructions",
]

_TASHKEEL_RE = re.compile(r"[\u064B-\u065F\u0670\u0640]")
_WHITESPACE_RE = re.compile(r"\s+")
_ARABIC_CHAR_MAP = str.maketrans({
    "أ": "ا",
    "إ": "ا",
    "آ": "ا",
    "ٱ": "ا",
    "ة": "ه",
    "ى": "ي",
    "ؤ": "و",
    "ئ": "ي",
})

_AR_BOUND_L = r"(?<![\u0600-\u06FF])"
_AR_BOUND_R = r"(?![\u0600-\u06FF])"

# Post-STT phonetic repair rules for Egyptian restaurant dishes, loanwords, and Mansoura/Cairo streets
_STT_LOANWORD_AND_PHONETIC_RULES: tuple[tuple[re.Pattern[str], str], ...] = (
    # English menu loanwords emitted by mixed-language Whisper/WebSpeech ASR
    (re.compile(r"\bcombo\b", re.IGNORECASE), "كومبو"),
    (re.compile(r"\bdouble\b", re.IGNORECASE), "دبل"),
    (re.compile(r"\bsingle\b", re.IGNORECASE), "سنجل"),
    (re.compile(r"\bspicy\b", re.IGNORECASE), "سبايسي"),
    (re.compile(r"\bextra\b", re.IGNORECASE), "إكسترا"),
    (re.compile(r"\b(?:barbecue|bbq)\b", re.IGNORECASE), "باربكيو"),
    (re.compile(r"\branch\b", re.IGNORECASE), "رانش"),
    (re.compile(r"\bcheddar\b", re.IGNORECASE), "شيدر"),
    (re.compile(r"\bmozzarella\b", re.IGNORECASE), "موتزاريلا"),
    (re.compile(r"\bcrispy\b", re.IGNORECASE), "كريسبي"),
    (re.compile(r"\bzinger\b", re.IGNORECASE), "زنجر"),
    (re.compile(r"\bshawarma\b", re.IGNORECASE), "شاورما"),
    (re.compile(r"\bburger\b", re.IGNORECASE), "برجر"),
    (re.compile(r"\bfries\b", re.IGNORECASE), "بطاطس"),
    (re.compile(r"\bfanta\b", re.IGNORECASE), "فانتا"),
    (re.compile(r"\bschweppes\b", re.IGNORECASE), "شويبس"),
    (re.compile(r"\bpepsi\b", re.IGNORECASE), "بيبسي"),
    (re.compile(r"\b(?:7\s*up|seven\s+up)\b", re.IGNORECASE), "سفن أب"),
    (re.compile(r"\bmirinda\b", re.IGNORECASE), "ميرندا"),
    (re.compile(r"\bsprite\b", re.IGNORECASE), "سبرايت"),
    (re.compile(r"\b(?:coca[-\s]?cola|coke|cola)\b", re.IGNORECASE), "كولا"),
    (re.compile(r"\bbig\s+tasty\b", re.IGNORECASE), "بيج تيستي"),
    # Arabic STT dish/beverage & pickup fulfillment misrecognitions
    (re.compile(rf"{_AR_BOUND_L}(و?)(?:[أإا]ستلام|[أإا]ستلم|هستلمه?|هاستلمه?)\s+من\s+الفرح{_AR_BOUND_R}"), r"\1استلام من الفرع"),
    (re.compile(rf"{_AR_BOUND_L}(و?)[أإا]ستلم\s+من\s+الفرع{_AR_BOUND_R}"), r"\1استلام من الفرع"),
    (re.compile(rf"{_AR_BOUND_L}من\s+الفرح{_AR_BOUND_R}"), "استلام من الفرع"),
    (re.compile(rf"{_AR_BOUND_L}(و?شاورما)\s+لحم[ةه]{_AR_BOUND_R}"), r"\1 لحم"),
    (re.compile(rf"{_AR_BOUND_L}(?:فانته|فانتة|فنطه|فنطة){_AR_BOUND_R}"), "فانتا"),
    (re.compile(rf"{_AR_BOUND_L}(?:شوبس|شويبز|شويبس){_AR_BOUND_R}"), "شويبس"),
    (re.compile(rf"{_AR_BOUND_L}(?:توميه|تومية|ثوميه){_AR_BOUND_R}"), "ثومية"),
    (re.compile(rf"{_AR_BOUND_L}(?:اكسترا|إكستره|اكستره){_AR_BOUND_R}"), "إكسترا"),
    (re.compile(rf"{_AR_BOUND_L}(?:باربيكيو|بربكيو){_AR_BOUND_R}"), "باربكيو"),
    (re.compile(rf"{_AR_BOUND_L}(?:سبايسى|اسبايسي|إسبايسي){_AR_BOUND_R}"), "سبايسي"),
    (re.compile(rf"{_AR_BOUND_L}(?:دابل){_AR_BOUND_R}"), "دبل"),
    (re.compile(rf"{_AR_BOUND_L}(?:كومبوا){_AR_BOUND_R}"), "كومبو"),
    # Common Mansoura / Cairo street & district ASR mishearings
    (re.compile(rf"{_AR_BOUND_L}تورين{_AR_BOUND_R}"), "توريل"),
    (re.compile(rf"{_AR_BOUND_L}المشايخ{_AR_BOUND_R}"), "المشاية"),
)


def sanitize_spoken_text(text: str) -> str:
    """Clean spoken text, converting `#1005` -> `رقم 1005` and stripping standalone `#`."""
    if not text:
        return ""
    pre = re.sub(r"(?:رقم\s+)?#\s*([0-9٠-٩]+)", r"رقم \1", text)
    pre = pre.replace("#", " ")
    return _base_sanitize_spoken_text(pre)


def normalize_stt_transcript(text: str) -> str:
    """Repair common Egyptian restaurant STT misrecognitions, English food loanwords, and street names."""
    if not text:
        return ""
    repaired = text.strip()
    for pattern, replacement in _STT_LOANWORD_AND_PHONETIC_RULES:
        repaired = pattern.sub(replacement, repaired)
    return _WHITESPACE_RE.sub(" ", repaired).strip()


def normalize_arabic_text(text: str) -> str:
    """Normalize Arabic/English text for fuzzy menu item & modifier matching."""
    if not text:
        return ""
    cleaned = _TASHKEEL_RE.sub("", text.strip().lower())
    cleaned = cleaned.translate(_ARABIC_CHAR_MAP)
    cleaned = re.sub(r"[^\w\s\u0600-\u06FF]", " ", cleaned)
    return _WHITESPACE_RE.sub(" ", cleaned).strip()


# ── Strict Culinary Special-Instructions Validator ──

_NOTE_FORBIDDEN_SYMBOLS_RE = re.compile(
    r"(https?://|www\.|[<>{}\[\]=@#\\|`~^$%*]|\b(?:select|drop|insert|delete|script|eval|exec)\b)",
    re.IGNORECASE,
)
_NOTE_REPEATED_CHAR_RE = re.compile(r"(.)\1{3,}")
_NOTE_LATIN_GIBBERISH_RE = re.compile(r"^[bcdfghjklmnpqrstvwxyz]{5,}$", re.IGNORECASE)

_NOTE_CONVERSATIONAL_FILLER = {
    "لو سمحت", "من فضلك", "تمام", "ماشي", "حاضر", "شكرا", "شكراً", "خلاص",
    "استنى شوية", "استني شويه", "ثانية واحدة", "ثانيه واحده", "الو", "ألو",
    "ايوه", "أيوة", "نعم", "لا", "بس كده", "كفايه", "كفاية", "يا فندم",
    "يا باشا", "يا معلم", "معلش", "ثواني", "لحظة", "لحظه", "اوكي", "ok", "okay",
    "please", "thanks", "thank you", "yes", "no", "wait", "hello", "hi",
}

_NOTE_NON_CULINARY_TERMS = {
    "كود", "بايثون", "برمجه", "برمجة", "جافا", "سياره", "سيارة", "عربيه", "عربية",
    "موبايل", "تليفون", "شاحن", "اشحن", "اشحنلي", "ماتش", "كوره", "كورة", "الاهلي",
    "الزمالك", "سياسه", "سياسة", "انتخابات", "امتحان", "مذاكره", "مذاكرة", "واجب",
    "بنك", "رصيد", "طقس", "جو", "فيلم", "اغنيه", "أغنية", "نكته", "نكتة", "قصه", "قصة",
    "دواء", "دكتور", "مستشفي", "مستشفى", "محامي", "قانون", "شغل", "وظيفه", "وظيفة",
    "python", "javascript", "code", "programming", "weather", "football", "soccer",
    "politics", "movie", "song", "joke", "phone", "charger", "car", "bank", "homework",
}

_NOTE_CULINARY_KEYWORDS = {
    # Customization actions / intensities
    "زياده", "زيادة", "اكسترا", "إكسترا", "extra", "دبل", "double",
    "بدون", "من غير", "بلا", "بلاش", "شيل", "no", "without", "remove",
    "قليل", "قليله", "خفيف", "خفيفه", "وسط", "متوسط", "متوسطه", "تقيل", "ثقيل", "كتير", "كثير",
    "حار", "حاره", "حامي", "حاميه", "سبايسي", "spicy", "mild", "بارد", "بارده", "ساقع", "ساقعه",
    "سخن", "سخنه", "ساخن", "ساخنه", "hot", "cold", "warm", "light", "less", "more",
    "محمص", "محمصه", "مقرمش", "مقرمشه", "طري", "طريه", "مستوي", "مستويه", "مشوي", "مشويه",
    "تقطيع", "مقطع", "مقطعه", "نصين", "نصفين", "اربع", "قطع", "cut", "sliced",
    "على جنب", "علي جنب", "على الجنب", "علي الجنب", "ع الجنب", "بره", "لوحده", "لوحدها", "منفصل", "منفصله",
    "side", "on the side", "separate", "well done", "medium", "rare", "crispy", "toasted",
    # Common restaurant ingredients, sauces, toppings & breads
    "جبنه", "جبنة", "جبن", "شيدر", "موتزاريلا", "موزاريلا", "رومي", "cheese", "cheddar", "mozzarella",
    "ثوميه", "ثومية", "توميه", "تومية", "ثوم", "توم", "garlic", "toum",
    "طحينه", "طحينة", "tahini", "حمص", "hummus",
    "صوص", "صلصه", "صلصة", "كاتشب", "مايونيز", "مسترده", "مستردة", "باربكيو", "رانش", "دبس", "رمان", "هريسه",
    "sauce", "ketchup", "mayo", "mayonnaise", "mustard", "bbq", "ranch", "pomegranate",
    "بصل", "طماطم", "خيار", "مخلل", "خس", "جرجير", "بقدونس", "فلفل", "هلابينو", "هالبينو", "شطه", "شطة", "زيتون", "مشروم", "ذره", "ذرة",
    "onion", "onions", "tomato", "tomatoes", "pickle", "pickles", "lettuce", "pepper", "jalapeno", "chili", "olives", "mushroom",
    "شربات", "قطر", "سكر", "ملح", "عسل", "قشطه", "قشطة", "فستق", "بندق", "مكسرات", "لوز", "شوكولاته", "شيكولاته", "نوتيلا", "لوتس",
    "syrup", "sugar", "salt", "honey", "cream", "pistachio", "nuts", "chocolate", "nutella",
    "عيش", "خبز", "صاج", "سوري", "كايزر", "فينو", "تورتيلا", "رقاق", "bread", "bun", "saj",
    "بطاطس", "فرايز", "رز", "ارز", "سلطه", "سلطة", "كولسلو", "ليمون", "خل", "زيت", "سمنه", "زبده",
    "fries", "rice", "salad", "lemon", "ice", "ثلج", "تلج", "فراخ", "دجاج", "لحم", "لحمه", "بيكون", "تركي", "سلامي",
    "chicken", "beef", "meat", "bacon", "turkey", "allergy", "حساسيه", "حساسية",
}

_NORMALIZED_FILLER_SET = {normalize_arabic_text(x) for x in _NOTE_CONVERSATIONAL_FILLER}
_NORMALIZED_NON_CULINARY_SET = {normalize_arabic_text(x) for x in _NOTE_NON_CULINARY_TERMS}
_NORMALIZED_CULINARY_SINGLE = {
    normalize_arabic_text(x) for x in _NOTE_CULINARY_KEYWORDS if " " not in normalize_arabic_text(x)
}
_NORMALIZED_CULINARY_PHRASES = tuple(
    normalize_arabic_text(x) for x in _NOTE_CULINARY_KEYWORDS if " " in normalize_arabic_text(x)
)


def validate_item_special_instructions(
    note: str,
    allowed_modifier_names: list[str] | None = None,
) -> tuple[bool, str | None]:
    """Validate that an item customization note is a clear, meaningful culinary instruction.

    Returns `(True, cleaned_note)` when valid, or `(False, None)` when the note is
    gibberish, conversational filler, off-topic, or non-culinary.
    """
    if not note or not isinstance(note, str):
        return False, None

    cleaned = _WHITESPACE_RE.sub(" ", note).strip(" ،,;؛.-•*:\"'()[]")
    if len(cleaned) < 2 or len(cleaned) > 80:
        return False, None

    if _NOTE_FORBIDDEN_SYMBOLS_RE.search(cleaned):
        return False, None

    if _NOTE_REPEATED_CHAR_RE.search(cleaned):
        return False, None

    norm = normalize_arabic_text(cleaned)
    if not norm or len(norm) < 2:
        return False, None

    # Reject pure numbers
    if norm.replace(" ", "").isdigit():
        return False, None

    words = norm.split()
    if len(words) > 10:
        return False, None

    # Reject pure conversational filler phrases
    if norm in _NORMALIZED_FILLER_SET:
        return False, None

    # Reject keyboard-mash / Latin gibberish tokens
    for w in words:
        if _NOTE_LATIN_GIBBERISH_RE.match(w):
            return False, None

    # Reject notes containing explicit non-culinary / off-topic terms
    word_set = set(words)
    if word_set & _NORMALIZED_NON_CULINARY_SET:
        return False, None
    for non_cul in _NORMALIZED_NON_CULINARY_SET:
        if len(non_cul) >= 4 and non_cul in norm:
            return False, None

    # Accept if it matches a known modifier option name for the item
    if allowed_modifier_names:
        norm_allowed = {normalize_arabic_text(m) for m in allowed_modifier_names if m and str(m).strip()}
        if norm in norm_allowed or any(a and (a in norm or norm in a) for a in norm_allowed if len(a) >= 3):
            return True, cleaned

    # Require at least one recognized culinary keyword or phrase
    has_culinary_phrase = any(phrase in norm for phrase in _NORMALIZED_CULINARY_PHRASES)
    has_culinary_word = bool(word_set & _NORMALIZED_CULINARY_SINGLE)
    if not has_culinary_word and not has_culinary_phrase:
        # Also handle Arabic definite-article ("ال") or possessive prefix ("بـ"/"و") on single culinary nouns
        stripped_words = {
            w[2:] if (w.startswith("ال") and len(w) > 4)
            else (w[1:] if (w.startswith(("و", "ب", "ل")) and len(w) > 3) else w)
            for w in words
        }
        has_culinary_word = bool(stripped_words & _NORMALIZED_CULINARY_SINGLE)

    if not has_culinary_word and not has_culinary_phrase:
        return False, None

    # Ensure if the note starts with a modifier action ("زيادة"/"بدون"), it has a real target word (not filler/gibberish)
    action_only = {"زياده", "اكسترا", "extra", "بدون", "بلا", "بلاش", "شيل", "قليل", "خفيف", "no", "without"}
    if word_set <= action_only:
        return False, None

    return True, cleaned
