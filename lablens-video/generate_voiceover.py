"""
Generates high-quality neural voiceover MP3 files for each LabLens AI Remotion scene
using `edge-tts` (`en-US-AndrewNeural`), measures each clip's exact duration with
`mutagen`, and writes `src/timings.json` so every scene syncs cleanly to audio.
"""
import asyncio
import json
import math
from pathlib import Path
import edge_tts
from mutagen.mp3 import MP3

VOICE = "en-US-AndrewNeural"
FPS = 30
PADDING_SEC = 0.75  # Breathing room at the end of each scene

SCENES = [
    {
        "id": "scene1",
        "title": "Title & Problem",
        "text": (
            "Welcome to LabLens AI, a full-stack web application built for our "
            "Introduction to Artificial Intelligence semester project. "
            "Across Pakistan, adults and family caregivers helping elderly parents "
            "often receive printed or photographed lab reports days before their doctor appointment. "
            "Dense abbreviations like Hb, TLC, SGPT, and HbA1c, combined with English-only tables, "
            "create unnecessary confusion and anxiety."
        ),
    },
    {
        "id": "scene2",
        "title": "Solution & Privacy by Design",
        "text": (
            "LabLens AI solves this with a calm, educational, privacy-first workflow "
            "deployed live on Vercel at lablensaii dot vercel dot app. "
            "Every page displays a clear educational disclaimer: LabLens explains lab values "
            "in general terms and never diagnoses, treats, or replaces a doctor. "
            "Uploaded photos and PDFs are processed strictly in memory and immediately discarded. "
            "Patient names, CNIC numbers, phone numbers, and addresses are never extracted or sent to AI."
        ),
    },
    {
        "id": "scene3",
        "title": "Upload & Vision Extraction",
        "text": (
            "Let us walk through the multi-step AI pipeline. "
            "After signing in with bcrypt-hashed Auth dot js credentials protected by login rate limiting, "
            "users snap a phone photo or upload a JPG, PNG, or three-page PDF. "
            "Images are automatically resized to twelve eighty pixels and compressed right in the browser. "
            "Before any AI call, the server enforces a five-report daily quota. "
            "Then our isolated provider adapter in lib slash ai dot ts invokes Gemini Vision "
            "to extract test names, values, units, and printed reference ranges into Zod-validated JSON."
        ),
    },
    {
        "id": "scene4",
        "title": "Human Confirmation & Deterministic Flags",
        "text": (
            "Nothing is saved blindly. Users review every extracted row in an editable confirmation table, "
            "where they can fix any OCR mistake, add missed tests, or remove extra rows. "
            "LabLens records exact field edits to measure real-world extraction accuracy. "
            "Next, pure TypeScript code in lib slash flags dot ts computes Low, Normal, High, "
            "or No-Range flags using only the ranges printed on the report. "
            "If any value exceeds a printed bound by more than fifty percent, a fixed rule-based critical banner "
            "warns the user to contact their doctor promptly."
        ),
    },
    {
        "id": "scene5",
        "title": "Plain-Language & Urdu Explanations",
        "text": (
            "In the second AI call, only sanitized test values, ranges, flags, and unit-matched trends are sent, "
            "with zero images and zero personal identity. "
            "The model generates a calm overall summary, plain-language explanations for flagged tests, "
            "and five to eight practical questions to ask the doctor. "
            "Users can toggle between English and Urdu with one click, with translations cached in MongoDB. "
            "Before saving, lib slash safety dot ts scans every English and Urdu line to block diagnoses "
            "or medication dosages, retrying once or falling back to guaranteed-safe text."
        ),
    },
    {
        "id": "scene6",
        "title": "History, Trend Charts & Dashboard",
        "text": (
            "Every confirmed report is stored per user and per family profile—such as Me, Mother, or Father—"
            "so trends never mix across people. "
            "Users can search and paginate their history, print clean doctor-visit PDFs, and view interactive "
            "Recharts line charts with shaded printed reference bands that strictly separate mismatched units. "
            "The dashboard summarizes saved reports, frequently flagged tests, user feedback, and edit accuracy, "
            "while Settings lets users delete a single report or permanently erase their entire account."
        ),
    },
    {
        "id": "scene7",
        "title": "Evaluation, Testing & Closing",
        "text": (
            "Under the hood, we evaluated our extraction pipeline on twenty-five purely synthetic lab reports "
            "spanning eighty-four test rows, including Urdu headers, tilted phone photos, missing ranges, "
            "and dummy PII headers. "
            "Prompt v1 achieved one hundred percent field accuracy with zero PII leaks, "
            "and Prompt v2 achieved one hundred percent on all twenty-four completed calls "
            "with one transient upstream five-oh-three spike. "
            "Our twenty-case safety suite blocked twelve of twelve unsafe outputs with zero false positives, "
            "and all fifty-five Vitest unit and cross-user security tests pass. "
            "Try LabLens AI live today at lablensaii dot vercel dot app."
        ),
    },
]


async def main():
    root = Path(__file__).parent
    audio_dir = root / "public" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    src_dir = root / "src"
    src_dir.mkdir(parents=True, exist_ok=True)

    timings = []
    current_frame = 0

    for scene in SCENES:
        out_mp3 = audio_dir / f"{scene['id']}.mp3"
        communicate = edge_tts.Communicate(scene["text"], VOICE, rate="+4%")
        await communicate.save(str(out_mp3))

        audio = MP3(str(out_mp3))
        duration_sec = audio.info.length
        duration_frames = math.ceil((duration_sec + PADDING_SEC) * FPS)

        timings.append(
            {
                "id": scene["id"],
                "title": scene["title"],
                "audioFile": f"audio/{scene['id']}.mp3",
                "audioDurationSec": round(duration_sec, 2),
                "startFrame": current_frame,
                "durationInFrames": duration_frames,
            }
        )
        print(f"Generated {scene['id']}.mp3 ({duration_sec:.2f}s -> {duration_frames} frames)")
        current_frame += duration_frames

    payload = {
        "fps": FPS,
        "totalFrames": current_frame,
        "totalDurationSec": round(current_frame / FPS, 2),
        "voice": VOICE,
        "scenes": timings,
    }
    (src_dir / "timings.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Total video length: {payload['totalDurationSec']:.2f}s ({current_frame} frames)")


if __name__ == "__main__":
    asyncio.run(main())
