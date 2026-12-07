# 🛡️ Forward Checker
**Check WhatsApp forwards before you share them – a Design Thinking project**

Forward Checker helps people, especially parents and grandparents, spot fake WhatsApp forwards. You paste a message and the app:
- gives it a **risk score (0–100)** with a clear verdict: ✅ Looks safe / ⚠️ Be careful / ⛔ Likely fake
- explains **why** in simple words
- **highlights the suspicious words** inside a WhatsApp-style chat bubble
- writes a **polite reply** you can send to the family group in one tap

It runs fully offline. There's nothing to install, no server and no AI API key.

---

## ▶️ How to run

### Option 1: Double-click (easiest)
1. Unzip `forward-checker.zip`.
2. Open the `forward-checker` folder.
3. Double-click **`index.html`**. It opens in your browser. That's it!

> Use **Google Chrome** or **Microsoft Edge** for the best experience. Voice typing (🎤 Speak) works best in Chrome.

### Option 2: VS Code + Live Server (recommended for the demo)
1. Install **VS Code** and the **Live Server** extension (by Ritwick Dey).
2. In VS Code, use **File → Open Folder → forward-checker**.
3. Right-click `index.html` and choose **"Open with Live Server"**.
4. It opens at `http://127.0.0.1:5500`. Voice input and the Paste button work reliably here.

### Option 3: Python local server
```bash
cd forward-checker
python -m http.server 8000
```
Then open **http://localhost:8000** in your browser.

### Option 4: Put it online (free) and open it on your phone
- **Netlify Drop:** go to https://app.netlify.com/drop and drag the `forward-checker` folder onto the page. You get a link instantly.
- **GitHub Pages:** upload the folder to a GitHub repo, then go to Settings → Pages → Deploy from branch.

---

## ✨ Features
| # | Feature | What it does |
|---|---------|--------------|
| 1 | 🔍 Smart warning-sign engine | 13 keyword rules + 8 style/link checks (urgency, chain forwards, free money, fake schemes, miracle cures, OTP/KYC scams, CAPS, "!!!", emojis, short links, fake-looking websites…) |
| 2 | 🎯 Risk gauge | An animated 0–100 score with a colour meter |
| 3 | 🖍️ Highlighted message | Suspicious words are marked inside a WhatsApp-style bubble (hover to see the reason) |
| 4 | 💡 Simple explanations | Every warning comes with a short tip |
| 5 | ✅ "What should you do?" | Clear next steps for each verdict, including the cyber-fraud helpline 1930 |
| 6 | 💬 Polite family reply | Copy it, or open WhatsApp with the reply already typed |
| 7 | 🔎 Fact-check shortcuts | Google Fact Check, Google search, PIB Fact Check, Alt News |
| 8 | 👵 Elder mode | Bigger text and buttons, and the result is read aloud automatically |
| 9 | 🔊 Read aloud | Text-to-speech in English, Hindi and Tamil |
| 10 | 🎤 Voice input | Speak the message instead of typing it |
| 11 | 🌐 3 languages | English, हिन्दी, தமிழ் (UI, verdicts, tips and replies) |
| 12 | 🎮 Practice game | A "Real or Fake?" quiz with explanations, score, best score and confetti |
| 13 | 🕘 History | Your recent checks are saved in the browser; click one to re-open it |
| 14 | 🧪 Testing dashboard | 👍/👎 feedback, stats and a **CSV export** for the "Test" stage of your report |
| 15 | 🌙 Dark mode, 📱 mobile friendly, welcome guide | Modern glass-style UI with animations |

Keyboard shortcut: **Ctrl + Enter** checks the message.

---

## 📁 Project structure
```
forward-checker/
├── index.html                 ← open this
├── css/style.css              ← all styling (light/dark, elder mode, responsive)
├── js/rules.js                ← detection engine (rules + scoring + highlighting)
├── js/i18n.js                 ← English / Hindi / Tamil text
├── js/data.js                 ← example messages + quiz questions
├── js/app.js                  ← UI logic (tabs, results, voice, quiz, history…)
├── docs/Design_Thinking_Report.md  ← ready-made content for your report/viva
└── README.md
```

## 🧠 How the scoring works
Each warning sign adds points, for example "asks you to forward" (+22), "asks for OTP/KYC" (+20) or "suspicious link" (+20). A link to an official site (.gov.in, trusted news) **subtracts** points. The total is capped at 100:
- **0–24:** ✅ Looks safe
- **25–49:** ⚠️ Be careful
- **50–100:** ⛔ Likely fake

To add a new rule, add an object to the `RULES` array in `js/rules.js` with an `id`, `icon`, `weight`, `label`, `tip` and regex `patterns`.

> ⚠️ This tool detects **warning signs**. It cannot prove a message is true or false. Always confirm with trusted sources.

**Tech used:** HTML5, CSS3, vanilla JavaScript, the Web Speech API (voice in and out) and localStorage. No frameworks or libraries.
