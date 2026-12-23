<div align="center">

# ផ្សងព្រេងអក្សរខ្មែរ

### Khmer Typing Adventure

ល្បែងរៀនវាយអក្សរខ្មែរយូនីកូដ សម្រាប់កុមារ
<br>
A pixel-art game that teaches children to type in Khmer Unicode

**[▶ លេងឥឡូវនេះ · Play now](https://entabotuk.github.io/khmer-typing/)**

![Main menu with Angkor Wat at sunset](assets/readme/menu.png)

</div>

Guide an explorer through the jungle and into the temples of Angkor. Each key you type correctly helps the explorer past the creatures in the way. The lessons start with single letters and build up to whole paragraphs.

## មេរៀន · Lessons

| | មេរៀន | Lesson | What you practise |
|---|---|---|---|
| 1 | ព្យញ្ជនៈគ្រឹះ | Basic Consonants | ក ខ គ ឃ ង and the rest of the consonants |
| 2 | ស្រៈនិស្ស័យ | Dependent Vowels | Vowels joined to consonants, then in words |
| 3 | ស្រៈពេញតួ | Independent Vowels | ឥ ឦ ឧ ឯ ឲ, then in words |
| 4 | ជើងព្យញ្ជនៈ | Consonant Subscripts | Words such as ខ្មែរ and ភ្នំពេញ |
| 5 | ពាក្យទូទៅ | Common Words | Rows of ten everyday words |
| 6 | កថាខណ្ឌ | Paragraphs | Real text with both kinds of space |
| ∞ | ផ្សងព្រេងគ្មានទីបញ្ចប់ | Endless Adventure | Keep going for as long as you can |

New players start at Lesson 1. After that, a **បានណែនាំ · Recommended** line marks the next lesson to play.

![Lesson cards](assets/readme/lessons.png)

## Features

- **On-screen keyboard** that lights up the next key, including Shift
- **Progress inside each word**, so you can see which letter or vowel comes next
- **Live speed, accuracy, time, score and errors**
- **Moving pixel-art scenes** inspired by Cambodia: jungle, villages, stone faces, temple halls and rooftops
- **Zero-width space practice** in Lesson 6, which can be switched off in Settings

| Lesson 4 | Lesson 5 |
|---|---|
| ![Lesson 4, typing words with subscripts](assets/readme/lesson-4.png) | ![Lesson 5, typing common words inside a temple](assets/readme/lesson-5.png) |

## Before you play

You need a computer with a physical keyboard and an up-to-date browser. The game isn't made for phones or tablets.

1. Add the **Khmer (NIDA)** keyboard in your computer's language settings.
2. Switch to it before you press Start.

Khmer uses two kinds of space, and the game treats them differently:

| Key | What it types |
|---|---|
| **Space** | A zero-width space. It is invisible and marks where one word ends. |
| **Shift + Space** | A normal space, which leaves a visible gap. |

The game currently follows the Windows Khmer (NIDA) layout. Support for the Mac's own Khmer layout is planned, so on a Mac some keys may not match yet.

## Run it on your computer

The game is plain HTML, CSS and JavaScript, so there is nothing to build. It has to be opened through a small local web server, not by double-clicking `index.html`. With [Python](https://www.python.org/) installed:

```bash
git clone https://github.com/EntabotUk/khmer-typing.git
cd khmer-typing
python -m http.server 8000
```

Then open <http://localhost:8000>.

| Folder or file | What it holds |
|---|---|
| `app.js` | The typing game |
| `lessons/` | The words and text for each lesson |
| `layout_nida.json`, `layout_macos.json` | The keyboard layouts (the Mac one isn't in use yet) |
| `menu/` | The main menu |
| `scene/` | The scenes, the creatures and the graphics engine |

## Credits

- Graphics engine: [pixelcore](https://github.com/xikhar/pixelcore) by Shikhar, under the MIT License
- Fonts: Moul, Hanuman, Kantumruy Pro, Cinzel and Outfit, from Google Fonts

## រក្សាសិទ្ធិ · Copyright

Copyright © 2026 Entabot UK / អ៊ុក ឥន្ទបុត្រ. All rights reserved. រក្សាសិទ្ធិគ្រប់យ៉ាង។

You may play the game for free. You may not copy, change, publish, sell or share its code, artwork or lesson content without written permission. See [LICENSE](LICENSE).
