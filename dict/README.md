# Bundled English–Chinese dictionary

`zh/<letter>.json` maps a lowercase word to `[phonetic, Chinese]`. An entry that starts with `=` points an inflected form to its base word (for example `"sprang": "=spring"`).

Built from [ECDICT](https://github.com/skywind3000/ECDICT) (MIT license, see `LICENSE-ECDICT`). The build kept common words (frequency rank up to 50,000, Collins/Oxford/exam word lists, and hyphenated words with a real dictionary meaning), dropped web-only senses, and converted the Chinese to Traditional (Taiwan) with OpenCC `s2twp`.
