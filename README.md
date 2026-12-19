# Al Quran Kareem — Salamot Quran Learning Core (SQLC)

Adaptive Quran Learning & Intelligent Recitation Assessment Platform — **Phase 1 Foundation**.

- **Platform:** Android Mobile (HopWeb compatible) & Desktop/Mobile Browsers
- **Stack:** Pure HTML, CSS, JavaScript, JSON, IndexedDB (with automatic LocalStorage fallback)
- **Dependencies:** Zero build tools, zero paid APIs
- **Theme:** Primary `#075b42`, Secondary `#087b55`, Gold `#c49a42` | Fonts: `Amiri`, `Hind Siliguri`, `Poppins`

## What Works in Phase 1
- **Placement Assessment** across 6 skill categories with independent per-skill scoring
- **LM-01: Hijaiyah Letters** — all 29 letters (28 + Hamza) with Makhraj, tips, examples, forms, bookmarks & 7-step workflow
- **LM-02: Arabic Letter Forms** — isolated, initial, medial & final connected forms + quiz
- **LM-03: Harakat** — Fatha, Kasra, Damma lessons, reading words, flashcards & quiz
- **Adaptive Learning Engine** — mastery unlocking (`>= 80%`), revision alerts (`< 60%`), recurring mistake detection, dynamic difficulty
- **Phase 2 Preview: Ayah Learning Map** — Surah Al-Fatihah, Ayah 1 (`بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ`) mapped to words, letters, Harakat & Tajweed notes (`teacher_review_required`)
- **Offline Persistence & Backup** — 14 core SQLC stores (+2 utility stores), JSON export/import & storage diagnostics
- **Honest STE Architecture View** — 9-step Salamot Tajweed Engine roadmap + local microphone hardware test (returns `"Unable to assess reliably"` — never fakes AI scoring)

## Verification
Run the Phase 1 automated data & engine test suite:
```bash
node tests/verify_phase1.js
```

## Documentation
- [Bangla Architecture & HopWeb Guide](docs/ARCHITECTURE_BN.md)
- [Database Schema (14 Core Stores)](docs/DATABASE_SCHEMA.md)
