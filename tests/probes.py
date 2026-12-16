"""Exercise the running app using only artificial speech and a loopback address."""

import io
import json
import time
import wave
from urllib.request import urlopen

from tools.samples import HOST, ROOT, invoke

if __name__ == "__main__":
    for _ in range(30):
        with urlopen(HOST + "/api/status", timeout=3) as r:
            if json.load(r)["state"] == "ready":
                break
        time.sleep(1)
    else:
        raise RuntimeError("Local voice engine unavailable")
    for name in ("intent.js", "trained.js", "questions.js", "logic.js", "app.js", "index.html"):
        served = urlopen(HOST + ("/" if name == "index.html" else "/" + name)).read()
        assert served == (ROOT / "public" / name).read_bytes(), name
    print("The live app serves the trained classifier and current interface.", flush=True)
    samples = [
        (
            "en",
            "Last year, the scholarship website froze and I could not submit the form. Am I eligible now?",
        ),
        ("hi", "पिछले साल पोर्टल अटक गया था और फॉर्म जमा नहीं हुआ। अब क्या करूँ?"),
        ("en", "What documents do I need for renewal?"),
        ("hi", "मेरा आवेदन जमा हो गया लेकिन अभी तक लंबित है।"),
    ]
    results = []
    for lang, text in samples:
        data = invoke("say", text.encode(), lang)
        heard = json.loads(invoke("hear", data, lang))
        results.append({"input": text, "heard": heard})
        print(heard, flush=True)
    for lang, line in [
        ("en", "Did you receive the scholarship last year?"),
        ("hi", "क्या पिछले साल आपको छात्रवृत्ति मिली थी?"),
    ]:
        data = invoke("say", line.encode(), lang)
        with wave.open(io.BytesIO(data)) as w:
            assert w.getnframes() > w.getframerate()
    (ROOT / "tests" / "speech.json").write_text(
        json.dumps(results, indent=2, ensure_ascii=False), encoding="utf8"
    )
