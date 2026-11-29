# Lemon Ear

An English listening and shadowing app that runs in the browser and installs to the phone's home screen.

- Plays the original lesson audio with sentence-by-sentence subtitles: continuous, shadowing and repeat modes.
- Tap any word for its meaning; save words as vocab cards reviewed on a forgetting-curve schedule.
- Practice: fill-in, sentence order, dictation and comprehension.

## Your content stays on your device

This repository holds only the app's code. Lessons, article text, vocab cards and progress are stored in each person's own browser on their own device, and are never uploaded here. Move them between devices with Settings → Backup / Restore.

## Install on a phone

1. Open the site in Safari (iPhone) or Chrome (Android).
2. iPhone: Share → Add to Home Screen. Android: menu → Install app.
3. Import a lesson file, or add a lesson from Add Lesson.

## Files

- `index.html`: the page
- `css/app.css`: styles and the four themes
- `js/app1.js`: storage, themes, home, import/export
- `js/app2.js`: lesson player, word popups, practice
- `js/app3.js`: review, vocab cards, adding lessons, settings
- `sw.js`: lets the app open offline (bump `VERSION` when shipping changes)
- `manifest.webmanifest`, `icons/`: home-screen install
