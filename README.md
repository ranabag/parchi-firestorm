# Parchi · firestorm

[Open the public demo](https://parchi-firestorm.vercel.app/) or double-click **start.cmd** for [offline speech on Windows](http://127.0.0.1:8773/). Keep the terminal open while using the desktop app.

Parchi helps students prepare a scholarship renewal checklist and a question for their college in English, Hindi or Hinglish. Practice 1.0 uses fictional rules. The app cannot check eligibility, access a portal or submit a form.

## Try it

- **Play a sample conversation** runs without a microphone.
- **The site froze → No → View college question** drafts a question about applying afresh.
- **More questions → Two forms got mixed up** asks whether the student submitted their form. Say “हम दोनों के फ़ॉर्म की जानकारी आपस में बदल गई थी।” Choose **Edit** if the transcript is wrong.

Use fictional details. The public app asks before using browser speech recognition, which may send audio to the browser provider. It has 88 recorded replies and can use installed voices. The desktop app runs Whisper and both voices locally. Start over or close the tab to clear a case. Downloaded notes remain on your device.

## Where to edit

| Folder | Contents |
| --- | --- |
| `public/` | Complete static website. Edit `index.html`, `style.css` and `app.js` for the interface, `logic.js` and `questions.js` for the dialogue. |
| `server/` | Local Python service and microphone adapter. On desktop, `/audio.js` serves `local.js` from this folder. |
| `training/` | Labelled questions, separate evaluation sets, classifier trainer and report. |
| `tools/` | Responsive preview, sample preparation and recorded speech generation. |
| `tests/` | Workflow, voice and browser simulations with synthetic examples. |

## Run and test

Run commands from this directory. Node.js 24 works without installing npm packages.

| Command | Purpose |
| --- | --- |
| `node tests/run.cjs` | Check the dialogue, edits, privacy boundaries, exports, web audio and both demos. |
| `.\start.cmd --check` | Check installed Windows voice models without using the microphone. |
| `py -3.12 -B -m tools.preview` | Open the [web version](http://127.0.0.1:8774/), [phone layouts](http://127.0.0.1:8774/mobile) or [tablet layouts](http://127.0.0.1:8774/tablet). |
| `py -3.12 -B -m tests.probes` | Refresh synthetic speech checks against the running desktop server. |
| `py -3.12 -B -m tools.samples` | Refresh the demo transcripts with the running desktop server. |
| `py -3.12 -B -m tools.clips` | Generate missing MP3s and rebuild `public/clips.js` after changing replies or demos. |

For a new Windows installation, install Python 3.12 x64 and run these PowerShell commands once. Models and libraries live outside the source tree.

```powershell
py -3.12 -m pip install --only-binary=:all: --target "$HOME\AppData\Local\Parchi\runtime" -r server/requirements.txt
py -3.12 -B -m server.models
.\start.cmd --check
.\start.cmd
```

## Training and deployment

Edit [questions.txt](training/questions.txt) to add phrasing. Each row contains a topic, English, Hindi and Hinglish separated by vertical bars. Run `node training/train.cjs` and then `node tests/run.cjs`. The trainer generates `public/trained.js` and [report.json](training/report.json). Keep evaluation examples separate. On 51 held-out questions the 624-example classifier routed 44 correctly, requested 6 clarifications and made 1 wrong prediction. This measures text routing only.

Vercel serves `public/` directly. Use **Other** with no build command. Link the existing `parchi-firestorm` project with the Vercel CLI before deploying. Run `npx vercel` for a preview and `npx vercel --prod` to update the public link. Keep personal files, training data and competition materials outside `public/`. Share the [production domain](https://parchi-firestorm.vercel.app/) because preview URLs may require sign-in.

## Voice credits

- The English female speaker is en_lim_F from Sulabh Katiyar, [Indic Tiny TTS Indian English](https://huggingface.co/sulabhkatiyar/indic-tiny-tts-english), 2026. The model and LIMMITS 2024 training data credit the SYSPIN project, © Indian Institute of Science, Bangalore, SPIRE Lab, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Parchi runs the ONNX weights unchanged with its own input formatting and inference code. The model builds on Matcha-TTS by Mehta et al. and Vocos by Siuzdak. The installed model folder includes the author's license and provenance notes.
- Hindi speech uses [Piper Priyamvada](https://huggingface.co/rhasspy/piper-voices/tree/main/hi/hi_IN/priyamvada/medium). Recognition uses [Systran faster-whisper-small](https://huggingface.co/Systran/faster-whisper-small). Review the model and runtime terms before redistribution.
