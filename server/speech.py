"""In-memory inference only. Models are installed by models.py, never fetched here."""

import io
import math
import os
import sys
import threading
import time
import wave

from .models import MODELS, ROOT

os.environ.update(
    HF_HUB_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1", OMP_NUM_THREADS="3", OPENBLAS_NUM_THREADS="1"
)
if (ROOT / "runtime").is_dir():
    sys.path.insert(0, str(ROOT / "runtime"))


class Speech:
    def __init__(self):
        self.asr = None
        self.voices = {}
        self.lock = threading.Lock()
        self.status = "loading"
        self.issue = ""

    def load(self):
        try:
            from faster_whisper import WhisperModel
            from piper_tts import PiperVoice

            from .voice import IndianEnglish

            self.voices["hi"] = PiperVoice.load(str(MODELS / "hi" / "hi_IN-priyamvada-medium.onnx"))
            self.voices["en"] = IndianEnglish(MODELS / "en_IN")
            self.asr = WhisperModel(
                str(MODELS / "asr"),
                device="cpu",
                compute_type="int8",
                cpu_threads=min(4, os.cpu_count() or 2),
                local_files_only=True,
            )
            self.status = "ready"
        except Exception as exc:  # noqa: BLE001 - the text interface still works if a model fails.
            self.issue = str(exc)
            self.status = "error"
            print(
                "Local voice setup needs attention:", type(exc).__name__, str(exc)[:230], flush=True
            )

    def say(self, text, lang):
        if not 1 <= len(text) <= 850 or lang not in self.voices:
            raise ValueError("Invalid speech request")
        buf = io.BytesIO()
        with self.lock, wave.open(buf, "wb") as out:
            self.voices[lang].synthesize_wav(text, out)
        return buf.getvalue()

    def hear(self, raw, lang):
        import numpy as np

        if lang not in ("hi", "en", "auto"):
            raise ValueError("Unsupported language")
        if not raw.startswith(b"RIFF"):
            raise ValueError("Expected WAV audio")
        with wave.open(io.BytesIO(raw)) as w:
            if (
                w.getnchannels() != 1
                or w.getsampwidth() != 2
                or not 8000 <= w.getframerate() <= 48000
                or not 0.15 <= w.getnframes() / w.getframerate() <= 22
            ):
                raise ValueError("Use a short mono WAV")
            sr = w.getframerate()
            audio = (
                np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768
            )
        if len(audio) < sr * 0.15:
            raise ValueError("Truncated WAV")
        if sr != 16000:
            audio = np.interp(
                np.arange(0, len(audio), sr / 16000), np.arange(len(audio)), audio
            ).astype(np.float32)
        length = round(len(audio) / 16000, 2)
        rms = float(np.sqrt((audio**2).mean()))
        if not math.isfinite(rms) or rms < 0.0018:
            return {"text": "", "uncertain": True, "lang": lang, "seconds": length}
        start = time.monotonic()
        audio = audio * min(8, 0.87 / max(0.001, float(np.max(np.abs(audio)))))
        with self.lock:
            segments, info = self.asr.transcribe(
                audio,
                language=None if lang == "auto" else lang,
                initial_prompt="छात्रवृत्ति, स्कॉलरशिप, रिन्यूअल, मार्कशीट, फीस की रसीद, रिजल्ट का स्क्रीनशॉट, कॉलेज।"
                if lang == "hi"
                else None,
                beam_size=2,
                temperature=0,
                condition_on_previous_text=False,
                without_timestamps=True,
                vad_filter=False,
                word_timestamps=False,
                max_new_tokens=110,
            )
            ss = list(segments)
        text = " ".join(x.text.strip() for x in ss).strip()
        risky = (
            not ss
            or not text
            or any(
                x.no_speech_prob > 0.72 or x.avg_logprob < -1.15 or x.compression_ratio > 2.4
                for x in ss
            )
        )
        if len(text) > max(48, length * 40):
            risky = True
        return {
            "text": text[:450],
            "uncertain": risky,
            "lang": info.language,
            "seconds": length,
            "ms": round((time.monotonic() - start) * 1000),
        }
