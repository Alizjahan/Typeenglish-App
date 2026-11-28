<p align="center">
  <img src="header1.jpg" alt="4000 Essential English Words Banner" width="100%" />
</p>

<h1 align="center">4000-Words</h1>

<p align="center">
  A focused, lightweight web application dedicated exclusively to mastering the <strong>4000 Essential English Words</strong> through interactive typing, audio pronunciation, visual cues, and spaced repetition.
</p>

<p align="center">
  <a href="https://alizjahan.github.io/4000-words/">
    <img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-0d9488?style=flat-square" alt="Live Demo" />
  </a>
  <img src="https://img.shields.io/badge/release-v1.0.0-blue?style=flat-square" alt="Release" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="License" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Maintainer-Alizjahan-purple?style=flat-square" alt="Maintainer" />
</p>

> [!NOTE]
> Live on **GitHub Pages**: [https://alizjahan.github.io/4000-words/](https://alizjahan.github.io/4000-words/)

---

## Overview

Learning vocabulary is most effective when paired with active recall and muscle memory. **4000-Words** combines the complete 6-book **4000 Essential English Words** dataset with a real-time typing engine, exact Persian translations, IPA phonetics, example sentences, native audio, and a Leitner-based spaced repetition system—running 100% client-side in the browser.

## Key Features

- **Complete 6-Book Curriculum:** All 3,600 essential words organized across Books 1–6.
- **Interactive Typing Engine:** Real-time keystroke validation with Cherry MX Blue mechanical switch sounds, keyboard guide, and keyboard shortcuts (`Enter`, `1`–`4`, `ArrowLeft`/`ArrowRight`).
- **Audio & Visual Learning:** Word & example audio playback (0.85x example speed), IPA pronunciation, and contextual imagery.
- **Exact Persian Translations:** Dedicated Persian headword translation alongside paired English/Persian definition and example cards.
- **Spaced Repetition Review:** Built-in Leitner box tracking (`Due` & immediate same-session re-queue for `unknown` words).
- **4 Built-in Themes & PWA Support:** 2 Light themes (`Light Warm` default, `Light Clean`) and 2 Dark themes (`Dark Midnight`, `Dark Slate`), plus mobile home-screen installability.

## Architecture & Technical Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build Tool:** Vite 8 (configured with `base: './'` for GitHub Pages)
- **Persistence:** Browser `localStorage` with JSON export/restore

```text
4000-words/
├── public/               # Fonts, PWA icons, mechanical sounds, and media assets
├── src/
│   ├── components/       # VocabDashboard, VocabularyPlayer, ProfileScreen, TypingEngine
│   ├── data/vocabulary/  # 4000 Essential English Words dataset & Persian translations
│   ├── services/         # Leitner progress, media playback, and local storage services
│   └── types/            # TypeScript definitions
└── vite.config.ts        # Vite + GitHub Pages configuration
```

## Installation & Setup

```bash
git clone https://github.com/Alizjahan/4000-Words.git
cd 4000-Words
npm install
npm run dev
```

## Deployment (GitHub Pages)

```bash
npm run build
```

The static bundle in `dist/` is deployed to the `gh-pages` branch and served at [https://alizjahan.github.io/4000-words/](https://alizjahan.github.io/4000-words/).

## Maintainer

- **Alizjahan** — [GitHub](https://github.com/Alizjahan)

## License

This project is licensed under the **MIT License**.
