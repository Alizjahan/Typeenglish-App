<p align="center">
  <img src="header.jpg" alt="4000 Essential English Words Banner" width="100%" />
</p>

<h1 align="center">4000 Essential English Words — Typing & Vocabulary App</h1>

<p align="center">
  A focused, lightweight, and bug-free web application dedicated exclusively to mastering the <strong>4000 Essential English Words</strong> through interactive typing, audio pronunciation, visual cues, and spaced repetition.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/release-v1.0.0-blue?style=flat-square" alt="Release" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="License" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Maintainer-Alizjahan-purple?style=flat-square" alt="Maintainer" />
</p>

> [!NOTE]
> This repository is streamlined exclusively for the **4000 Essential English Words** curriculum (`4000-words-app/`) and is pre-configured with relative asset paths (`base: './'`) for seamless **GitHub Pages** deployment.

---

## Overview

Learning vocabulary is most effective when paired with active recall and muscle memory. This application combines the complete 6-book **4000 Essential English Words** dataset with a real-time typing engine, Persian meanings, IPA phonetics, example sentences, and a Leitner-style spaced repetition review system—all running 100% client-side in the browser.

## ✨ Key Features

- **📚 Complete 6-Book Curriculum:** All 4,000 essential words organized across Books 1–6.
- **⌨️ Interactive Typing Engine:** Real-time keystroke validation with visual keyboard and finger-placement guides.
- **🔊 Audio & Visual Learning:** Native word & example audio playback, IPA pronunciation, and contextual imagery.
- **🇮🇷 Persian Translations:** Clear Persian definitions and translated example sentences for every word.
- **🔁 Spaced Repetition Review:** Built-in Leitner box tracking (`Due` & `Hard` words) in the Review tab.
- **🎨 Customizable Themes:** Multiple built-in UI themes with local progress export/import.

## 🏗️ Architecture & Technical Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Build Tool:** Vite 8 (configured with `base: './'` for GitHub Pages)
- **Persistence:** Browser `localStorage` with JSON backup/restore

```text
4000-words-app/
├── public/               # Static assets & fonts
├── src/
│   ├── components/       # UI screens (VocabDashboard, VocabularyPlayer, ReviewScreen, ProfileScreen)
│   ├── data/vocabulary/  # 4000 Essential English Words dataset (eew_books.ts)
│   ├── services/         # Progress tracking, TTS, media, and storage services
│   └── types/            # TypeScript definitions
└── vite.config.ts        # Vite + GitHub Pages configuration
```

## 🚀 Installation & Setup

```bash
cd 4000-words-app
npm install
npm run dev
```

## ⚙️ Configuration & Usage

To build the production bundle for **GitHub Pages**:

```bash
cd 4000-words-app
npm run build
```

The static output is generated in `4000-words-app/dist/` and can be deployed directly to GitHub Pages.

## Maintainer

- **Alizjahan** — [GitHub](https://github.com/Alizjahan)

## License

This project is licensed under the **MIT License**.
