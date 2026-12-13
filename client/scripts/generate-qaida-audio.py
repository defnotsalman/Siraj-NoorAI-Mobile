# Generates bundled Noorani Qaida audio clips (Arabic neural voice via
# edge-tts) into client/public/qaida-audio/ + a manifest JSON mapping
# Arabic text -> file name. Run on a machine with internet:
#   pip install edge-tts && python scripts/generate-qaida-audio.py
# Clips are bundled in the APK so Qaida audio works offline and does not
# depend on the phone having an Arabic TTS voice (Android WebView often
# has none — that was the silent-audio bug).
import asyncio, json, os, sys
import edge_tts

VOICE = "ar-SA-HamedNeural"
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "qaida-audio")

# Letter names in Qaida order (matches QAIDA_LETTERS in src/data/qaida.js)
LETTER_NAMES = ["أَلِف","بَاء","تَاء","ثَاء","جِيم","حَاء","خَاء","دَال","ذَال","رَاء","زَاي","سِين","شِين","صَاد","ضَاد","طَاء","ظَاء","عَيْن","غَيْن","فَاء","قَاف","كَاف","لَام","مِيم","نُون","وَاو","هَاء","هَمْزَة","يَاء"]
LETTERS = ["ا","ب","ت","ث","ج","ح","خ","د","ذ","ر","ز","س","ش","ص","ض","ط","ظ","ع","غ","ف","ق","ك","ل","م","ن","و","ه","ء","ي"]
EXAMPLES = ["آمِين","بَاب","تِين","ثَمَر","جَنَّة","حَمْد","خَيْر","دِين","ذِكْر","رَحْمَة","زَيْتُون","سَلَام","شَمْس","صَلَاة","ضِيَاء","طَيِّب","ظِلّ","عِلْم","غَيْب","فَجْر","قَمَر","كِتَاب","لَيْل","مَاء","نُور","وَرْد","هُدَى","أَمَل","يَد"]
PRACTICE = ["ب","ت","م","ن","ل","ر","س","ق"]
MARKS = ["َ","ِ","ُ","ً","ٍ","ٌ"]  # fatha kasra damma fathatan kasratan dammatan
MADD = ["بَا","تَا","مَا","نَا","بُو","تُو","مُو","نُو","بِي","تِي","مِي","نِي","بَوْ","بَيْ","خَوْف","بَيْت"]
SUKOON = ["أَبْ","أَتْ","أَمْ","أَنْ","أَقْ","أَسْ"]
SHADDA = ["بَّ","تَّ","مَّ","نَّ","إِنَّ","أُمّ"]

def clips():
    items = []  # (key_text, spoken_text, filename)
    for i, (letter, name) in enumerate(zip(LETTERS, LETTER_NAMES), 1):
        items.append((letter, name, f"letter-{i:02d}.mp3"))
    for i, ex in enumerate(EXAMPLES, 1):
        items.append((ex, ex, f"example-{i:02d}.mp3"))
    n = 0
    for mark in MARKS:
        for letter in PRACTICE:
            n += 1
            form = letter + mark
            items.append((form, form, f"form-{n:03d}.mp3"))
    for form in MADD + SUKOON + SHADDA:
        n += 1
        items.append((form, form, f"form-{n:03d}.mp3"))
    return items

async def main():
    os.makedirs(OUT, exist_ok=True)
    manifest = {}
    items = clips()
    for idx, (key, spoken, fname) in enumerate(items, 1):
        path = os.path.join(OUT, fname)
        manifest[key] = fname
        if os.path.exists(path) and os.path.getsize(path) > 2000:
            continue
        for attempt in range(3):
            try:
                await edge_tts.Communicate(spoken, VOICE, rate="-15%").save(path)
                break
            except Exception as e:
                print(f"retry {fname}: {e}", flush=True)
                await asyncio.sleep(2)
        print(f"{idx}/{len(items)} {fname}", flush=True)
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print("DONE", len(manifest))

if __name__ == "__main__":
    asyncio.run(main())
