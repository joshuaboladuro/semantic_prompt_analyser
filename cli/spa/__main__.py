"""Score messages for sentiment and emotion with the models the web app uses.

spa reviews.csv
spa reviews.csv --column review -o scored.csv
spa reviews.csv --by product
spa reviews.csv --themes
spa reviews.csv --themes --report report.md
spa --text "Thanks so much, the new update is brilliant"
"""

from __future__ import annotations

import argparse
import io
import os
import re
import sys
from pathlib import Path

from .breakdown import break_down, summarise_groups
from .files import Loaded, neutralise_formula, read_file, write_csv
from .language import LanguageCheck
from .markdown import markdown_report
from .models import Embedder, Emotion, EmotionHead, SentimentModel
from .report import (
    CSV_HEADER,
    Scored,
    kept_column_name,
    runs_past_the_models,
    summarise,
    summarise_themes,
    to_row,
)
from .themes import find_themes, theme_of_each_message

REPO_MODELS = Path(__file__).resolve().parents[2] / "frontend" / "public" / "models"
# Every control character but the tab and the new line.
_CONTROL_CODES = re.compile(r"[\x00-\x08\x0b-\x1f\x7f-\x9f]")


def printable(text: str) -> str:
    """Leave out codes that would let a message clear the screen or rename the window."""
    return _CONTROL_CODES.sub("", text)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="spa",
        description="Score messages for sentiment and emotion. Everything runs on this machine.",
    )
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument(
        "file", nargs="?", type=Path, help="a .csv file or a text file with one message per line"
    )
    source.add_argument("--text", help="score one message instead of a file")
    parser.add_argument(
        "--column",
        help="CSV column to read, by header (default: one named text, message, review or similar, "
        "else the one with the most words)",
    )
    parser.add_argument(
        "--by",
        metavar="NAME",
        help="CSV column to split the results by, by header, such as product or region",
    )
    parser.add_argument(
        "-o", "--output", type=Path, help="where to write the results (default: <file>.scored.csv)"
    )
    parser.add_argument("--no-emotions", action="store_true", help="skip the emotion model")
    parser.add_argument(
        "--themes",
        action="store_true",
        help="group the messages by meaning and add a theme column",
    )
    parser.add_argument(
        "--report",
        type=Path,
        metavar="FILE",
        help="also write the summary as a Markdown report, with the split and themes when --by and --themes are given",
    )
    parser.add_argument(
        "--models",
        type=Path,
        default=Path(os.environ.get("SPA_MODELS", REPO_MODELS)),
        help="folder holding the model files (default: frontend/public/models in this repo)",
    )
    return parser


def score(
    texts: list[str], models_dir: Path, with_emotions: bool, with_themes: bool
) -> tuple[list[Scored], list[list[int]] | None]:
    """Score every message, and group them into themes when asked to."""
    sentiment = SentimentModel(models_dir)
    language = LanguageCheck(models_dir)
    emotions: list[Emotion | None] = [None] * len(texts)
    themes = None
    if with_emotions or with_themes:
        embedder = Embedder(models_dir)
        embeddings = [embedder.embed(text) for text in texts]
        if with_emotions:
            head = EmotionHead(models_dir)
            emotions = [head.clearest(embedding) for embedding in embeddings]
        if with_themes:
            themes = find_themes(embeddings)

    results = [
        Scored(text, sentiment.score(text), emotion, language.looks_foreign(text))
        for text, emotion in zip(texts, emotions, strict=True)
    ]
    return results, themes


def check_paths(source: Path | None, *outputs: Path | None) -> None:
    """Refuse a file that cannot be written, or that would replace another, before the scoring."""
    taken = {source.resolve()} if source else set()
    for path in filter(None, outputs):
        if not path.parent.is_dir():
            raise ValueError(f"there is no folder called {path.parent}")
        if path.resolve() in taken:
            raise ValueError(f"writing to {path} would replace the messages or the results")
        taken.add(path.resolve())


def main(argv: list[str] | None = None) -> int:
    try:
        code = run(argv)
        sys.stdout.flush()
        return code
    except BrokenPipeError:
        # Whatever was reading the output, such as head, has seen enough. Python writes out what
        # is left as it closes, so that goes nowhere instead of failing again.
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())
        return 0


def run(argv: list[str] | None) -> int:
    # Windows gives output sent to a file an encoding without emoji, which would stop the run.
    if isinstance(sys.stdout, io.TextIOWrapper):
        sys.stdout.reconfigure(errors="replace")
    args = build_parser().parse_args(argv)
    for option in ("by", "themes", "report"):
        if getattr(args, option) and args.text is not None:
            print(f"spa: --{option} needs a file of messages, not --text", file=sys.stderr)
            return 1
    if not (args.models / "sentiment").is_dir():
        print(f"spa: no models found in {args.models}", file=sys.stderr)
        return 1

    if args.file and args.file.is_dir():
        print(f"spa: {args.file} is a folder, not a file of messages", file=sys.stderr)
        return 1

    try:
        output = args.output or (args.file and args.file.with_suffix(".scored.csv"))
        check_paths(args.file, output, args.report)
        loaded = (
            # A terminal can pass on half a character, which the models cannot read.
            Loaded([args.text.encode("utf-8", "replace").decode()])
            if args.text is not None
            else read_file(args.file, args.column, args.by)
        )
    except (OSError, ValueError) as error:
        print(printable(f"spa: {error}"), file=sys.stderr)
        return 1
    texts = loaded.messages
    if not any(text.strip() for text in texts):
        print("spa: no messages to score", file=sys.stderr)
        return 1

    results, themes = score(texts, args.models, not args.no_emotions, args.themes)
    if args.text is not None:
        print_one(results[0])
        return 0

    header, rows = CSV_HEADER, [to_row(result) for result in results]
    if loaded.days and any(loaded.days):
        header = [*header, "date"]
        rows = [[*row, day or ""] for row, day in zip(rows, loaded.days, strict=True)]
    if loaded.groups:
        header = [*header, kept_column_name(args.by)]
        rows = [
            [*row, neutralise_formula(group)]
            for row, group in zip(rows, loaded.groups, strict=True)
        ]
    if themes is not None:
        names = theme_of_each_message(texts, themes)
        header = [*header, "theme"]
        rows = [[*row, name or ""] for row, name in zip(rows, names, strict=True)]
    write_csv(output, header, rows)

    breakdown = break_down(results, args.by, loaded.groups) if loaded.groups else None
    if args.report:
        args.report.write_text(markdown_report(results, themes, breakdown), encoding="utf-8")
    print(printable(summarise(results)))
    if breakdown:
        print(printable("\n" + summarise_groups(breakdown)))
    if themes is not None:
        print(printable("\n" + summarise_themes(texts, themes)))
    print(f"\nWrote {output}")
    if args.report:
        print(f"Wrote {args.report}")
    return 0


def print_one(result: Scored) -> None:
    for label, percent in result.percents.items():
        print(f"{label:<9}{percent:>6}%")
    if result.emotion:
        print(f"{'emotion':<9}{result.emotion.label} {result.emotion.score * 100:.1f}%")
    if result.foreign:
        print("\nThis may not be in English, where the scores are close to a guess.")
    if runs_past_the_models(result.text):
        print("\nThis is very long. The models stop reading after about 2,000 characters.")


if __name__ == "__main__":
    sys.exit(main())
