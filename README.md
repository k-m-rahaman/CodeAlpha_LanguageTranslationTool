# Verba — Language Translation Studio

> **Say it naturally, in any language.**  
> Clear translation for text, voice, photos, documents, and live conversations — built as **Task 1** of the **CodeAlpha Artificial Intelligence Internship**.

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=flat-square&logo=fastapi&logoColor=white)
![Frontend](https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JS-14B8A6?style=flat-square)
![Zero API Keys](https://img.shields.io/badge/API%20Keys-Zero%20Required-111827?style=flat-square)

---

## Overview

**Verba** is a locally-run, full-stack language translation workspace built with a **Python + FastAPI** backend and a custom **HTML, CSS, and JavaScript** frontend. Designed with zero paid API keys and a clean minimalist interface, it combines automatic multi-engine failover with tone controls, audio playback, document translation, and daily language practice.

---

## Key Features

- **Multi-Engine Fallback Pipeline:** Automatically routes translation requests through fallback providers when an engine times out or hits rate limits, reporting live response latency (`ms`).
- **Four Translation Modes:** Supports **Text**, **Photo**, **Document**, and **Conversation** workflows in one workspace.
- **Tone & Meaning Verification:** Switch between **Standard**, **Formal**, and **Casual** tones, with built-in **Auto Detect**, language swapping, and **Check Meaning** verification.
- **Phonetic Transliteration & TTS Audio:** Displays pronunciation guides and plays spoken translations with adjustable playback speed (`1.0x`), plus microphone voice input.
- **PDF Document Parsing:** Extracts and translates text directly from uploaded PDF documents on the backend using `pypdf`.
- **Phrase of the Day & Local History:** Surfaces curated cultural phrases with pronunciation and context alongside searchable **Recent History**, bookmarks, `Ctrl + K` quick commands, and **Light / Dark mode**.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python, FastAPI, Uvicorn, `pypdf` |
| **Translation & Audio** | Multi-engine neural translation with automatic fallback, Text-to-Speech (TTS) |
| **Frontend** | Vanilla HTML5, CSS3 (glassmorphic minimalist UI), JavaScript |

---

## Getting Started

### 1. Clone the repository
```bash
git clone [https://github.com/k-m-rahaman/CodeAlpha_LanguageTranslationTool.git](https://github.com/k-m-rahaman/CodeAlpha_LanguageTranslationTool.git)
cd CodeAlpha_LanguageTranslationTool
```

### 2. Set up a virtual environment & install dependencies
```bash
python -m venv .venv
# Windows (PowerShell)
.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

### 3. Run the application
```bash
python app.py
```
*(Or run on a dedicated port: `python -m uvicorn app:app --host 127.0.0.1 --port 8001`)*

Open **`http://127.0.0.1:8001`** (or `:8000` if using default `app.py` settings) in your browser.

---

## Author

**Kazi Mustafijur Rahaman**  
GitHub: [@k-m-rahaman](https://github.com/k-m-rahaman)  
Built for the **CodeAlpha Artificial Intelligence Internship** (Task 1).