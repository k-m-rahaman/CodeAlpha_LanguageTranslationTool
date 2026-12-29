import io
import threading
import webbrowser
from pathlib import Path

import uvicorn
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from gtts import gTTS
from pydantic import BaseModel
from pypdf import PdfReader

from translator_engine import LANGUAGES, lookup_word, translate_text

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="Verba — Liquid Glass Translation Studio")
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


class TranslateRequest(BaseModel):
    text: str
    source: str = "auto"
    target: str = "ar"
    engine: str = "auto"
    tone: str = "standard"


class WordRequest(BaseModel):
    word: str
    source: str
    target: str
    engine: str = "auto"


class TTSRequest(BaseModel):
    text: str
    lang: str = "en"
    slow: bool = False


@app.get("/")
def serve_home():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/languages")
def get_languages():
    return {"languages": LANGUAGES}


@app.post("/api/translate")
def api_translate(req: TranslateRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty.")
    try:
        return translate_text(
            text=req.text,
            src_code=req.source,
            tgt_code=req.target,
            preferred_engine=req.engine,
            tone=req.tone,
        )
    except Exception as err:
        raise HTTPException(status_code=502, detail=str(err))


@app.post("/api/word")
def api_word(req: WordRequest):
    if not req.word.strip():
        raise HTTPException(status_code=400, detail="Word is required.")
    try:
        return lookup_word(req.word, req.source, req.target, req.engine)
    except Exception as err:
        raise HTTPException(status_code=502, detail=str(err))


@app.post("/api/tts")
def api_tts(req: TTSRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text is required for audio synthesis.")
    try:
        lang = req.lang if req.lang in {"zh-CN", "zh-TW"} else req.lang.split("-")[0]
        tts = gTTS(text=req.text[:1500], lang=lang, slow=req.slow)
        buf = io.BytesIO()
        tts.write_to_fp(buf)
        buf.seek(0)
        return Response(content=buf.read(), media_type="audio/mpeg")
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Audio playback is unavailable for this language.",
        )


@app.post("/api/document")
async def api_document(
    file: UploadFile = File(...),
    target: str = Form(...),
    engine: str = Form("auto"),
):
    filename = file.filename or "document"
    raw = await file.read()

    if filename.lower().endswith(".pdf"):
        try:
            reader = PdfReader(io.BytesIO(raw))
            full_text = "\n\n".join((p.extract_text() or "").strip() for p in reader.pages)
        except Exception as err:
            raise HTTPException(status_code=400, detail=f"Unable to parse PDF: {err}")
    else:
        full_text = raw.decode("utf-8", errors="ignore")

    paragraphs = [p.strip() for p in full_text.split("\n\n") if p.strip()]
    if not paragraphs:
        paragraphs = [line.strip() for line in full_text.splitlines() if line.strip()]
    if not paragraphs:
        raise HTTPException(status_code=400, detail="No readable text found in document.")

    paragraphs = paragraphs[:25]
    aligned = []
    engine_used = ""
    total_ms = 0

    for para in paragraphs:
        try:
            res = translate_text(para, "auto", target, engine)
            aligned.append(
                {
                    "source": para,
                    "translated": res["translated_text"],
                    "is_rtl": res["is_rtl"],
                }
            )
            engine_used = res["engine"]
            total_ms += res["latency_ms"]
        except Exception as err:
            aligned.append({"source": para, "translated": f"[Error: {err}]", "is_rtl": False})

    return {
        "filename": filename,
        "target_code": target,
        "engine": engine_used,
        "latency_ms": total_ms,
        "segments": aligned,
        "full_translated": "\n\n".join(seg["translated"] for seg in aligned),
    }


if __name__ == "__main__":
    print("\n  Verba Liquid Glass Studio -> http://127.0.0.1:8000\n")
    threading.Timer(1.2, lambda: webbrowser.open("http://127.0.0.1:8000")).start()
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=False)