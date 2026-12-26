"""Shared settings for training, exporting and scoring the sentiment model."""
from __future__ import annotations

import re
import unicodedata

BASE_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
DATASET = "cardiffnlp/tweet_eval"
DATASET_CONFIG = "sentiment"
LABELS = ["negative", "neutral", "positive"]
MAX_LENGTH = 96

_USER = re.compile(r"@\w+")
_LINK = re.compile(r"https?://\S+")
# Bold, italic and script letters pasted into social posts, full width ones, and joined
# letters such as the "fi" in text copied from a PDF.
_STYLED_LETTERS = re.compile(
    "[\U0001d400-\U0001d7ff\u2102\u210a-\u2113\u2115\u2119-\u211d"
    "\u2124\u2128\u212c\u212d\u212f-\u2131\u2133\u2134\ufb00-\ufb06\uff01-\uff5e]"
)
# Emoji, arrows, numbers in circles or boxes and the shapes people use as bullets. \u20e3 is the
# box drawn round the digit before it.
_SYMBOL = (
    "\U0001f000-\U0001faff\u203c\u2049\u20e3\u2190-\u21ff\u2219"
    "\u2300-\u23ff\u2460-\u24ff\u25a0-\u27bf\u2b00-\u2bff"
)
_SYMBOLS = re.compile(f"[{_SYMBOL}][{_SYMBOL}\ufe0f\u200d]*")
EMOJI = re.compile("[\U0001f000-\U0001faff\u2600-\u27bf\u2b50\u2b55]")


def readable(text: str) -> str:
    """Rewrite the characters that would make the tokenizer give up on a whole word.

    An unknown symbol takes the word it touches with it, so symbols get a space on each side.
    """
    plain = _STYLED_LETTERS.sub(lambda match: unicodedata.normalize("NFKC", match[0]), text)
    return _SYMBOLS.sub(lambda match: f" {match[0]} ", plain)


def normalise(text: str) -> str:
    """Mask user names and links the way TweetEval does, so any text matches the training data."""
    return readable(_LINK.sub("http", _USER.sub("@user", text)))
