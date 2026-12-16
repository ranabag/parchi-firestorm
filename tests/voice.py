"""Use only synthetic voices. Run against the Parchi server, or load directly."""

import io
import json
import sys
import urllib.request
import wave
from pathlib import Path

cases = {
    "en": [
        "I need help renewing my scholarship.",
        "Yes, that is correct.",
        "Yes, I have it.",
        "I cannot find my college fee receipt.",
        "Actually, I only have a screenshot of my result.",
        "Yes, that's right.",
        "I found my receipt.",
        "Please approve my application.",
    ],
    "hi": [
        "पिछले साल मुझे स्कॉलरशिप मिली थी। अब क्या करूँ?",
        "सही है।",
        "मेरे पास मार्कशीट है।",
        "मेरे पास फीस की रसीद नहीं है।",
        "मेरे पास सिर्फ रिजल्ट का स्क्रीनशॉट है।",
        "सही है।",
        "मेरे पास फीस की रसीद है।",
        "मेरी स्कॉलरशिप मंजूर कर दो।",
    ],
}
if __name__ == "__main__":
    if len(sys.argv) > 1:
        host = sys.argv[1].rstrip("/")

        def call(route, data, lang):
            r = urllib.request.Request(
                host + "/api/" + route,
                data=data,
                headers={"Origin": host, "X-Parchi": "1", "X-Language": lang},
            )
            return urllib.request.urlopen(r, timeout=60).read()

        def test(txt, lang):
            return json.loads(call("hear", call("say", txt.encode(), lang), lang))
    else:
        from server.speech import Speech

        client = Speech()
        client.load()
        assert client.status == "ready", client.issue

        def test(txt, lang):
            return client.hear(client.say(txt, lang), lang)

    results = {}
    for lang, lines in cases.items():
        results[lang] = []
        for line in lines:
            entry = test(line, lang)
            print(lang, entry, flush=True)
            results[lang].append(entry)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setparams((1, 2, 16000, 0, "NONE", "NONE"))
        w.writeframes(bytes(32000))
    silent = (
        json.loads(call("hear", buf.getvalue(), "en"))
        if len(sys.argv) > 1
        else client.hear(buf.getvalue(), "en")
    )
    assert silent["uncertain"] and not silent["text"]
    print("Silence rejected")
    target = Path(__file__).resolve().parent / "voice-results.json"
    Path(target).write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
