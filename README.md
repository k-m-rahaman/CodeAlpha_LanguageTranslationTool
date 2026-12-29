# Verba — Language Translation Studio

**CodeAlpha Artificial Intelligence Internship — Task 1**

Verba is a full-stack language translation web application built with **FastAPI**, **Python**, and vanilla **HTML/CSS/JavaScript**. It pairs a resilient multi-engine translation backend with a calm, responsive interface supporting 35 languages, voice input/playback, multi-script photo OCR, bilingual document alignment, and interactive practice tools.

## Features

- **Real-Time Text Translation:** Translates across 35 languages with automatic language detection, live debounced translation, phonetic pronunciation guides, and native right-to-left (RTL) support for Arabic, Urdu, Persian, and Hebrew.
- **Multi-Engine Resilience:** Routes requests through a server-side Python pipeline using Google Neural (`gtx`) with automatic fallback to MyMemory and Lingva APIs.
- **Tone & Nuance Tools:** Switch between **Standard**, **Formal**, and **Casual** registers, click alternative phrasings, tap any translated word for a floating dictionary lookup, or run a one-click **Check meaning** back-translation.
- **Voice & Audio:** Browser speech dictation, normal (`1.0x`) and slower (`0.75x`) learner text-to-speech playback via `gTTS`, and a Web Audio reactive waveform.
- **Photo OCR Mode:** Extract text locally in the browser across 15 scripts using `Tesseract.js` and translate it instantly.
- **Bilingual Document Mode:** Upload `.pdf`, `.txt`, or `.md` files to inspect translated paragraphs side by side against the original text and export the result as `.txt`.
- **Live Conversation Mode:** Two-way cross-language dialogue with microphone input and optional automatic speech playback.
- **Learning & Library:** Daily Phrase of the Day, journey-line Recent History, Saved Phrasebook with JSON export, flip Flashcards (synced with saved phrases), Quick Vocabulary Quiz, Light/Dark themes, and `Ctrl+K` quick command search.

## Tech Stack

- **Backend:** Python, FastAPI, Uvicorn, `requests`, `gTTS`, `pypdf`, `langdetect`
- **Frontend:** HTML5, CSS3, ES6 JavaScript, Web Audio API, Web Speech API, `Tesseract.js` (client-side OCR)

## Project Structure

```text
CodeAlpha_LanguageTranslationTool/
├── app.py                  # FastAPI server & REST API endpoints
├── translator_engine.py    # Multi-engine translation, tone & lexicon logic
├── requirements.txt        # Python dependencies
├── .gitignore
├── README.md
└── static/
    ├── index.html          # Workspace layout & interactive sections
    ├── styles.css          # Light/dark themes, responsive layout & motion
    ├── script.js           # Client state, live API calls, OCR & audio
    └── favicon.svg         # App icon
```

## Run Locally

1. Clone the repository:
   ```bash
   git clone [https://github.com/k-m-rahaman/CodeAlpha_LanguageTranslationTool.git](https://github.com/k-m-rahaman/CodeAlpha_LanguageTranslationTool.git)
   cd CodeAlpha_LanguageTranslationTool
   ```

2. Create and activate a virtual environment:
   ```bash
   python -m venv .venv
   .venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Start the server:
   ```bash
   python app.py
   ```
   Open `http://127.0.0.1:8000` in your browser.

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` | Open quick search command bar |
| `Ctrl + Enter` | Translate immediately |
| `Ctrl + Shift + S` | Swap source and target languages |
| `Ctrl + L` | Listen to current translation |