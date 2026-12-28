"""FastAPI server that exposes the sentiment analyser over HTTP.

Endpoints:
    GET  /               health check
    GET  /model-info     model name and label list
    POST /analyse        accepts {"text": str}, returns the scores for one text
    POST /analyse/batch  accepts {"texts": [str, ...]}, returns the scores for each

Run locally:
    uvicorn api:app --reload --port 8000
"""
from __future__ import annotations

import re
from typing import Annotated

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, BeforeValidator, Field

from sentiment import DEFAULT_MODEL, SentimentAnalyser, SentimentResult

MAX_TEXT_LENGTH = 2000
MAX_BATCH_SIZE = 100

app = FastAPI(title="Semantic Prompt Analyser API", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

analyser = SentimentAnalyser()

# Half of an emoji, which is left when a program cuts a message off at a set length.
_BROKEN_CHARACTER = re.compile("[\ud800-\udfff]")


def _mend(text: object) -> object:
    """Stand in for broken characters, which cannot be read by the model or sent back."""
    return _BROKEN_CHARACTER.sub("\ufffd", text) if isinstance(text, str) else text


Text = Annotated[str, BeforeValidator(_mend), Field(min_length=1, max_length=MAX_TEXT_LENGTH)]


class AnalyseRequest(BaseModel):
    text: Text


class BatchRequest(BaseModel):
    texts: list[Text] = Field(..., min_length=1, max_length=MAX_BATCH_SIZE)


class Scores(BaseModel):
    positive: float
    neutral: float
    negative: float


class AnalyseResponse(BaseModel):
    text: str
    label: str
    score: float
    scores: Scores


class BatchResponse(BaseModel):
    results: list[AnalyseResponse]


def _to_response(result: SentimentResult) -> AnalyseResponse:
    return AnalyseResponse(
        text=result.text,
        label=result.label,
        score=result.score,
        scores=Scores(**result.scores),
    )


@app.exception_handler(RequestValidationError)
def refuse(_request: Request, error: RequestValidationError) -> JSONResponse:
    """Say what is wrong without echoing the input, because not all of it can be sent back."""
    detail = [{key: problem[key] for key in ("type", "loc", "msg")} for problem in error.errors()]
    return JSONResponse({"detail": detail}, status_code=422)


@app.get("/")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "sentiment-prompt-analyser"}


@app.get("/model-info")
def model_info() -> dict[str, object]:
    return {
        "model": DEFAULT_MODEL,
        "labels": ["positive", "neutral", "negative"],
    }


@app.post("/analyse", response_model=AnalyseResponse)
def analyse(req: AnalyseRequest) -> AnalyseResponse:
    try:
        return _to_response(analyser.analyse(req.text))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/analyse/batch", response_model=BatchResponse)
def analyse_batch(req: BatchRequest) -> BatchResponse:
    try:
        results = analyser.analyse_many(req.texts)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return BatchResponse(results=[_to_response(result) for result in results])
