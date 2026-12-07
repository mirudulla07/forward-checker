/* =========================================================
   Forward Checker – Rule Engine
   Looks for WARNING SIGNS that are common in fake forwards.
   It does not use AI / ML – every rule is explainable.
   ========================================================= */
(function (global) {
  'use strict';

  // ---------- Keyword / pattern rules ----------
  const RULES = [
    {
      id: 'chain', icon: '📢', weight: 22,
      label: { en: 'Asks you to forward or share it', hi: 'आगे भेजने या शेयर करने को कहता है', ta: 'பகிரவோ அனுப்பவோ சொல்கிறது' },
      tip: { en: 'Real news never begs you to forward it.', hi: 'असली खबर आपसे आगे भेजने की विनती नहीं करती।', ta: 'உண்மையான செய்தி பகிருமாறு கெஞ்சாது.' },
      patterns: [
        /\b(please\s+)?(share|forward|send)\s+(this|it|to\s+(all|everyone|every|your|\d+)|with\s+(all|everyone|every|your|\d+))\b/gi,
        /\b(to|in)\s+\d+\s+(groups|people|friends|contacts|persons)\b/gi,
        /\b(sabko\s+(bhejo|bhejein|share\s+karo)|aage\s+bhejo|forward\s+karo|share\s+karo)\b/gi,
        /(शेयर\s*करें|शेयर\s*करो|फॉरवर्ड|आगे\s*भेज|सभी\s*को\s*भेज)/g,
        /(பகிருங்கள்|பகிரவும்|அனுப்புங்கள்|ஃபார்வர்டு)/g,
        /\b(don'?t|do\s+not)\s+(ignore|break\s+the\s+chain|delete\s+this)\b/gi,
        /\b(share|forward)\s+(to|and)\s+(keep|activate|get|win|unlock)\b/gi
      ]
    },
    {
      id: 'urgency', icon: '⏰', weight: 16,
      label: { en: 'Creates hurry or panic', hi: 'जल्दबाज़ी या घबराहट पैदा करता है', ta: 'அவசரம் அல்லது பதற்றத்தை உண்டாக்குகிறது' },
      tip: { en: 'Fake messages rush you so you don\'t stop and think.', hi: 'फ़र्ज़ी संदेश जल्दी करवाते हैं ताकि आप सोचें नहीं।', ta: 'போலிச் செய்திகள் யோசிக்க விடாமல் அவசரப்படுத்தும்.' },
      patterns: [
        /\b(urgent(ly)?|immediately|right\s+now|hurry(\s+up)?|asap|last\s+chance|act\s+fast|today\s+only|within\s+\d+\s*(hours?|minutes?|mins?)|before\s+(it'?s\s+)?too\s+late|breaking\s+news|time\s+is\s+running\s+out)\b/gi,
        /\b(jaldi|turant|abhi\s+ke\s+abhi|fauran)\b/gi,
        /(तुरंत|फौरन|जल्दी|अभी\s*के\s*अभी)/g,
        /(உடனே|உடனடியாக|அவசரம்)/g
      ]
    },
    {
      id: 'money', icon: '💰', weight: 18,
      label: { en: 'Promises free gifts, prizes or money', hi: 'मुफ्त तोहफ़े, इनाम या पैसे का वादा', ta: 'இலவசப் பரிசு, பணம் தருவதாகச் சொல்கிறது' },
      tip: { en: 'Nobody gives away free money on WhatsApp.', hi: 'व्हाट्सऐप पर कोई मुफ्त पैसे नहीं बाँटता।', ta: 'வாட்ஸ்அப்பில் யாரும் இலவசப் பணம் தருவதில்லை.' },
      patterns: [
        /\b(free|muft)\b[^.!?\n]{0,20}?\b(recharge|gifts?|laptops?|scooty|bikes?|money|cash|i-?phones?|mobiles?|data|ration|gas|tablets?|vouchers?)\b/gi,
        /\b(you('ve|\s+have)?\s+won|winner|lottery|lucky\s+draw|jackpot|cash\s?prize|cashback|claim\s+(your|now|it)|reward\s+of)\b/gi,
        /(मुफ्त|फ्री|इनाम|लॉटरी|कैशबैक)/g,
        /(இலவச|பரிசு|லாட்டரி|வென்றீர்கள்)/g
      ]
    },
    {
      id: 'scheme', icon: '🏛️', weight: 16,
      label: { en: 'Claims a government scheme or announcement', hi: 'सरकारी योजना या घोषणा का दावा', ta: 'அரசுத் திட்டம் / அறிவிப்பு என்று கூறுகிறது' },
      tip: { en: 'Check real schemes on official .gov.in websites only.', hi: 'असली योजनाएँ सिर्फ़ .gov.in वेबसाइट पर जाँचें।', ta: 'உண்மையான திட்டங்களை .gov.in தளங்களில் மட்டும் சரிபாருங்கள்.' },
      patterns: [
        /\b(govt|government|sarkar|pm|prime\s+minister|cm|chief\s+minister|ministry)\b[^.!?\n]{0,40}?\b(giving|will\s+give|gives|is\s+offering|announced|free|scheme|yojana|distributing)\b/gi,
        /\byojana\b/gi,
        /(सरकार[^।!?\n]{0,30}(दे\s*रही|देगी|मुफ्त|फ्री|योजना)|योजना)/g,
        /(அரசு[^.!?\n]{0,30}(இலவச|வழங்கு|திட்ட))/g
      ]
    },
    {
      id: 'health', icon: '💊', weight: 20,
      label: { en: 'Miracle cure or health claim', hi: 'चमत्कारी इलाज या सेहत का दावा', ta: 'அதிசய மருந்து / உடல்நலக் கூற்று' },
      tip: { en: 'Ask a real doctor. No home remedy cures cancer or diabetes.', hi: 'असली डॉक्टर से पूछें। कोई घरेलू नुस्खा कैंसर ठीक नहीं करता।', ta: 'உண்மையான மருத்துவரிடம் கேளுங்கள்.' },
      patterns: [
        /\b(cures?|cured|miracle|magic\s+remedy|home\s+remedy|doctors\s+(hate|don'?t\s+want)|big\s+pharma)\b/gi,
        /\b100\s?%\s?(cure|guaranteed|effective|results?|working)\b/gi,
        /\b(kills?|destroys?|removes?)\s+(the\s+)?(virus|cancer|corona|covid|bacteria|toxins)\b/gi,
        /(इलाज|चमत्कार|रामबाण|जड़\s*से\s*खत्म)/g,
        /(குணமாகும்|அதிசய|மருந்து\s*இல்லாமல்)/g
      ]
    },
    {
      id: 'fear', icon: '⚠️', weight: 12,
      label: { en: 'Uses scary warnings or threats', hi: 'डराने वाली चेतावनी या धमकी', ta: 'பயமுறுத்தும் எச்சரிக்கை / மிரட்டல்' },
      tip: { en: 'Fear makes people share without checking.', hi: 'डर की वजह से लोग बिना जाँचे शेयर करते हैं।', ta: 'பயம் சரிபார்க்காமல் பகிர வைக்கும்.' },
      patterns: [
        /\b(dangerous|deadly|death|dies?|danger|alert|warning|beware|hacked|hackers?|banned|arrested|blocked|suspended|disconnected|disconnection|will\s+be\s+(closed|deactivated|deleted|disconnected))\b/gi,
        /(सावधान|खतरा|मौत|बंद\s*हो\s*जाएंगे|ब्लॉक)/g,
        /(ஆபத்து|எச்சரிக்கை|மரணம்|முடக்கப்படும்)/g
      ]
    },
    {
      id: 'authority', icon: '🎓', weight: 14,
      label: { en: 'Uses a big name without proof', hi: 'बिना सबूत बड़े नाम का इस्तेमाल', ta: 'ஆதாரம் இல்லாமல் பெரிய பெயரைப் பயன்படுத்துகிறது' },
      tip: { en: 'If WHO or NASA really said it, it would be on their website.', hi: 'अगर WHO या NASA ने कहा होता तो उनकी वेबसाइट पर होता।', ta: 'WHO / NASA சொன்னால் அவர்கள் இணையதளத்தில் இருக்கும்.' },
      patterns: [
        /\bWHO\b\s+(has\s+)?(confirmed|announced|warned|declared|says|said)\b/g,
        /\b(nasa|unicef|unesco|google|rbi|police|bbc|cnn|aiims|isro|scientists?|doctors?|experts?)\s+(has\s+|have\s+)?(says?|said|confirmed|announced|warned|warns|declared|found|proved)\b/gi,
        /\b(according\s+to\s+(sources|reports|experts)|sources\s+say|officially\s+(confirmed|announced))\b/gi,
        /\b(nasa|isro|unicef|who)\s+will\b/gi,
        /\b(whatsapp|facebook|instagram)\s+will\s+(start\s+charging|be\s+(paid|deleted|shut))\b/gi,
        /\b(message|news|alert|notice)\s+from\s+(whatsapp|facebook|instagram|google|nasa|rbi)(\s+team)?\b/gi
      ]
    },
    {
      id: 'emotional', icon: '🥺', weight: 14,
      label: { en: 'Emotional pressure or guilt', hi: 'भावनात्मक दबाव या अपराधबोध', ta: 'உணர்ச்சி அழுத்தம் / குற்ற உணர்வு' },
      tip: { en: 'Guilt and blessings are used to make you forward.', hi: 'आशीर्वाद या अपराधबोध से फॉरवर्ड करवाया जाता है।', ta: 'ஆசீர்வாதம், குற்ற உணர்வு மூலம் பகிர வைப்பார்கள்.' },
      patterns: [
        /\b(if\s+you\s+(don'?t|do\s+not|didn'?t)\s+(share|forward|send)|bad\s+luck|good\s+luck\s+will|god\s+(will|bless)|lord\s+bless|curse|shame\s+on|true\s+patriot|real\s+indian|proud\s+indian|have\s+a\s+heart|(everyone|people|those)\s+you\s+love|save\s+a\s+life|can\s+save\s+lives)\b/gi,
        /(भगवान|अशुभ|सच्चे\s*भारतीय)/g,
        /(கடவுள்\s*அருள்|துரதிர்ஷ்ட)/g
      ]
    },
    {
      id: 'personal', icon: '🔐', weight: 24,
      label: { en: 'Asks for OTP, KYC or personal details', hi: 'OTP, KYC या निजी जानकारी माँगता है', ta: 'OTP, KYC அல்லது தனிப்பட்ட விவரங்களைக் கேட்கிறது' },
      tip: { en: 'Banks NEVER ask for OTP or PIN on WhatsApp. Never share it.', hi: 'बैंक कभी व्हाट्सऐप पर OTP या PIN नहीं माँगते।', ta: 'வங்கிகள் வாட்ஸ்அப்பில் OTP கேட்காது. பகிராதீர்கள்.' },
      patterns: [
        /\b(otp|cvv|password|bank\s+details|account\s+number|aadhaa?r|pan\s+(card|number)|kyc|upi\s+pin|atm\s+pin)\b/gi,
        /\b(update|complete|verify)\s+(your\s+)?(kyc|account|pan|aadhaa?r)\b/gi,
        /\b(share|send|tell|give)\s+(the\s+|your\s+)?(otp|pin|cvv|password)\b/gi,
        /\bcall\s+(this|the\s+following)\s+(officer|number|executive)\b/gi,
        /(ओटीपी|केवाईसी|आधार)/g,
        /(ஓடிபி|கேஒய்சி|ஆதார்)/g
      ]
    },
    {
      id: 'forwarded', icon: '🔁', weight: 10,
      label: { en: 'Copied / forwarded many times', hi: 'कई बार कॉपी / फॉरवर्ड किया गया', ta: 'பல முறை நகலெடுக்கப்பட்டது / அனுப்பப்பட்டது' },
      tip: { en: 'Nobody knows who wrote it first.', hi: 'किसी को नहीं पता कि इसे पहले किसने लिखा।', ta: 'முதலில் யார் எழுதியது என்று தெரியாது.' },
      patterns: [
        /\b(forwarded\s+(many\s+times|as\s+received)|as\s+received|received\s+as\s+forward|copy\s?pasted?|copied\s+from)\b/gi
      ]
    },
    {
      id: 'vague', icon: '🗣️', weight: 12,
      label: { en: 'Vague source ("my friend said…", "100% true")', hi: 'अस्पष्ट स्रोत ("मेरे दोस्त ने कहा…", "100% सच")', ta: 'தெளிவற்ற மூலம் ("என் நண்பர் சொன்னார்…")' },
      tip: { en: 'Saying "100% true" does not make it true.', hi: '"100% सच" लिखने से बात सच नहीं होती।', ta: '"100% உண்மை" என்று எழுதினால் உண்மையாகாது.' },
      patterns: [
        /\b(my\s+(friend|cousin|uncle|relative|brother|sister)|a\s+friend|someone)\s+(who\s+)?(works?|working)\s+(at|in|for)\b/gi,
        /\b(100\s?%\s?(true|real|correct|genuine)|this\s+is\s+(true|real|not\s+fake)|not\s+a\s+joke|confirmed\s+news|verified\s+news)\b/gi,
        /(100\s?%\s?सच|यह\s*सच\s*है|पक्की\s*खबर)/g,
        /(100\s?%\s?உண்மை|இது\s*உண்மை)/g
      ]
    },
    {
      id: 'toogood', icon: '🤑', weight: 18,
      label: { en: 'Too good to be true (easy money)', hi: 'सच होने के लिए बहुत अच्छा (आसान पैसा)', ta: 'நம்ப முடியாத அளவுக்கு நல்லது (எளிதான பணம்)' },
      tip: { en: 'Easy money offers are almost always scams.', hi: 'आसान पैसे के ऑफ़र लगभग हमेशा धोखा होते हैं।', ta: 'எளிதான பணம் என்பது பெரும்பாலும் மோசடி.' },
      patterns: [
        /\b(earn|make)\s+(₹|rs\.?\s?|inr\s?|\$)?\d[\d,]*/gi,
        /\b(work\s+from\s+home|no\s+investment|guaranteed\s+(income|returns|profit)|double\s+your\s+(money|investment)|risk[-\s]free|easy\s+money|part[-\s]time\s+job)\b/gi,
        /(घर\s*बैठे\s*कमाएं|गारंटीड|पैसा\s*डबल)/g,
        /(வீட்டிலிருந்தே\s*சம்பாதி|இரட்டிப்பு)/g
      ]
    },
    {
      id: 'sensational', icon: '😱', weight: 12,
      label: { en: 'Shocking / sensational words', hi: 'चौंकाने वाले / सनसनीखेज़ शब्द', ta: 'அதிர்ச்சியூட்டும் / பரபரப்பான சொற்கள்' },
      tip: { en: 'Shock words are used to grab clicks, not inform.', hi: 'चौंकाने वाले शब्द ध्यान खींचने के लिए होते हैं।', ta: 'அதிர்ச்சிச் சொற்கள் கவனம் ஈர்க்கவே.' },
      patterns: [
        /\b(shocking|unbelievable|you\s+won'?t\s+believe|must\s+(watch|read|see)|viral|exposed|secret|hidden\s+truth|they\s+don'?t\s+want\s+you\s+to\s+know|mainstream\s+media)\b/gi,
        /(चौंकाने|वायरल|ज़रूर\s*देखें)/g,
        /(அதிர்ச்சி|வைரல்|ரகசியம்)/g
      ]
    }
  ];

  // ---------- Structural checks (style & links) ----------
  const STRUCT = {
    caps: { icon: '🔠', weight: 10,
      label: { en: 'Written in CAPITAL letters to grab attention', hi: 'ध्यान खींचने के लिए बड़े अक्षरों में लिखा है', ta: 'கவனம் ஈர்க்க பெரிய எழுத்துகளில் உள்ளது' },
      tip: { en: 'Trusted news is not written in all caps.', hi: 'भरोसेमंद खबरें बड़े अक्षरों में नहीं लिखी जातीं।', ta: 'நம்பகமான செய்திகள் இப்படி எழுதப்படாது.' } },
    exclaim: { icon: '❗', weight: 8,
      label: { en: 'Too many exclamation marks (!!!)', hi: 'बहुत ज़्यादा विस्मयादिबोधक चिह्न (!!!)', ta: 'அதிகமான ஆச்சரியக் குறிகள் (!!!)' },
      tip: { en: 'Lots of "!!!" is a sign of hype.', hi: 'बहुत "!!!" का मतलब है बढ़ा-चढ़ाकर बात।', ta: '"!!!" அதிகம் என்றால் மிகைப்படுத்தல்.' } },
    emoji: { icon: '🎉', weight: 6,
      label: { en: 'Too many emojis', hi: 'बहुत ज़्यादा इमोजी', ta: 'அதிகமான எமோஜிகள்' },
      tip: { en: 'Official messages rarely use many emojis.', hi: 'आधिकारिक संदेशों में इतने इमोजी नहीं होते।', ta: 'அதிகாரப்பூர்வ செய்திகளில் இத்தனை எமோஜி இருக்காது.' } },
    shortlink: { icon: '🔗', weight: 15,
      label: { en: 'Uses a shortened / hidden link', hi: 'छोटा / छिपा हुआ लिंक है', ta: 'சுருக்கப்பட்ட / மறைக்கப்பட்ட இணைப்பு' },
      tip: { en: 'Short links hide where they really go. Don\'t click.', hi: 'छोटे लिंक असली पता छिपाते हैं। क्लिक न करें।', ta: 'சுருக்க இணைப்புகள் உண்மை முகவரியை மறைக்கும்.' } },
    badlink: { icon: '🚫', weight: 20,
      label: { en: 'Suspicious website link', hi: 'संदिग्ध वेबसाइट लिंक', ta: 'சந்தேகமான இணையதள இணைப்பு' },
      tip: { en: 'Fake sites copy names like "gov" or "bank". Real ones end with .gov.in.', hi: 'नकली साइटें "gov" या "bank" जैसे नाम चुराती हैं।', ta: 'போலித் தளங்கள் "gov", "bank" போன்ற பெயர்களைப் பயன்படுத்தும்.' } },
    insecure: { icon: '🔓', weight: 5,
      label: { en: 'Link is not secure (http)', hi: 'लिंक सुरक्षित नहीं है (http)', ta: 'இணைப்பு பாதுகாப்பானது அல்ல (http)' },
      tip: { en: 'Safe sites start with https://', hi: 'सुरक्षित साइटें https:// से शुरू होती हैं।', ta: 'பாதுகாப்பான தளங்கள் https:// என்று தொடங்கும்.' } },
    trusted: { icon: '✅', weight: -12,
      label: { en: 'Links to an official / known source', hi: 'आधिकारिक / जाने-माने स्रोत का लिंक', ta: 'அதிகாரப்பூர்வ / அறியப்பட்ட மூலத்தின் இணைப்பு' },
      tip: { en: 'Good sign! Still open the link and read it yourself.', hi: 'अच्छा संकेत! फिर भी लिंक खोलकर खुद पढ़ें।', ta: 'நல்ல அறிகுறி! இணைப்பைத் திறந்து படியுங்கள்.' } },
    nosource: { icon: '❓', weight: 6,
      label: { en: 'No source mentioned', hi: 'कोई स्रोत नहीं बताया गया', ta: 'மூலம் குறிப்பிடப்படவில்லை' },
      tip: { en: 'Ask: who wrote this, and where is the proof?', hi: 'पूछें: यह किसने लिखा, और सबूत कहाँ है?', ta: 'கேளுங்கள்: இதை யார் எழுதினார்? ஆதாரம் எங்கே?' } }
  };

  const SHORTENERS = ['bit.ly', 'tinyurl.com', 'goo.gl', 't.co', 'cutt.ly', 'rb.gy', 'is.gd', 'shorturl.at', 'tiny.cc', 'ow.ly', 's.id', 'rebrand.ly', 't.ly'];
  const BAD_TLD = /\.(xyz|top|tk|ml|ga|cf|gq|buzz|click|site|online|live|icu|cyou|monster|rest|loan|win|work)$/;
  const TRUSTED_SUFFIX = /(\.gov\.in|\.nic\.in|\.gov|\.edu|\.edu\.in|\.ac\.in|who\.int|un\.org|rbi\.org\.in)$/;
  const KNOWN_NEWS = ['thehindu.com', 'indianexpress.com', 'ndtv.com', 'bbc.com', 'bbc.co.uk', 'reuters.com', 'apnews.com',
    'hindustantimes.com', 'timesofindia.indiatimes.com', 'altnews.in', 'boomlive.in', 'factly.in', 'pib.gov.in'];
  const LOOKALIKE = /(gov|govt|sarkar|bank|sbi|rbi|kyc|yojana|free|offer|claim|reward|prize|lottery|gift)/;

  const URL_RE = /(https?:\/\/[^\s]+|www\.[^\s]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\/[^\s]*)/gi;

  function hostOf(url) {
    return url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[\/?#:]/)[0].toLowerCase().replace(/[.,)]+$/, '');
  }
  function isTrusted(host) {
    return TRUSTED_SUFFIX.test(host) || KNOWN_NEWS.some(d => host === d || host.endsWith('.' + d));
  }

  // ---------- Main analyzer ----------
  function analyze(text) {
    text = String(text || '');
    const findings = [];
    const marks = [];
    let score = 0;

    // 1) keyword rules
    RULES.forEach(rule => {
      const hits = [];
      rule.patterns.forEach(re => {
        re.lastIndex = 0;
        for (const m of text.matchAll(re)) {
          if (!m[0].trim()) continue;
          hits.push(m[0].trim());
          marks.push({ start: m.index, end: m.index + m[0].length, rule: rule.id });
        }
      });
      if (hits.length) {
        const uniq = [...new Set(hits.map(h => h.toLowerCase()))];
        const pts = rule.weight + Math.min(8, (uniq.length - 1) * 4);
        score += pts;
        findings.push({ id: rule.id, icon: rule.icon, label: rule.label, tip: rule.tip, points: pts, examples: uniq.slice(0, 3) });
      }
    });

    const addStruct = (id, examples) => {
      const s = STRUCT[id];
      score += s.weight;
      findings.push({ id, icon: s.icon, label: s.label, tip: s.tip, points: s.weight, examples: examples || [] });
    };

    // 2) CAPS
    const letters = text.replace(/[^A-Za-z]/g, '');
    const upper = text.replace(/[^A-Z]/g, '');
    if (letters.length >= 25 && upper.length / letters.length > 0.3) addStruct('caps');

    // 3) exclamation
    const exCount = (text.match(/!/g) || []).length;
    if (exCount >= 3 || /!{2,}/.test(text)) {
      addStruct('exclaim', ['!'.repeat(Math.min(exCount, 5))]);
      for (const m of text.matchAll(/!{2,}/g)) marks.push({ start: m.index, end: m.index + m[0].length, rule: 'exclaim' });
    }

    // 4) emoji
    let emojiCount = 0;
    try { emojiCount = (text.match(/\p{Extended_Pictographic}/gu) || []).length; } catch (e) { /* old browser */ }
    if (emojiCount >= 6) addStruct('emoji');

    // 5) links
    const urls = [];
    URL_RE.lastIndex = 0;
    for (const m of text.matchAll(URL_RE)) urls.push({ url: m[0], start: m.index, end: m.index + m[0].length });
    let short = [], bad = [], insecure = [], trusted = [];
    urls.forEach(u => {
      const host = hostOf(u.url);
      if (!host) return;
      if (isTrusted(host)) { trusted.push(host); return; }
      if (SHORTENERS.includes(host)) { short.push(host); marks.push({ start: u.start, end: u.end, rule: 'shortlink' }); }
      else if (BAD_TLD.test(host) || LOOKALIKE.test(host)) { bad.push(host); marks.push({ start: u.start, end: u.end, rule: 'badlink' }); }
      if (/^http:\/\//i.test(u.url)) insecure.push(host);
    });
    if (short.length) addStruct('shortlink', short);
    if (bad.length) addStruct('badlink', bad);
    if (insecure.length) addStruct('insecure', insecure);
    if (trusted.length) addStruct('trusted', trusted);

    // 6) no source
    if (!urls.length && text.length > 140 && !/\b(source|official|website|notice|circular|press\s+release)\b/i.test(text)) addStruct('nosource');

    score = Math.max(0, Math.min(100, Math.round(score)));
    const level = score < 25 ? 'safe' : score < 50 ? 'susp' : 'fake';
    findings.sort((a, b) => b.points - a.points);
    return { score, level, findings, marks, urls: urls.map(u => u.url) };
  }

  // ---------- Helpers ----------
  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function highlight(text, marks, labelFor) {
    const sorted = [...marks].sort((a, b) => a.start - b.start || b.end - a.end);
    const merged = [];
    sorted.forEach(m => {
      const last = merged[merged.length - 1];
      if (last && m.start < last.end) { last.end = Math.max(last.end, m.end); }
      else merged.push({ ...m });
    });
    let html = '', pos = 0;
    merged.forEach(m => {
      html += escapeHTML(text.slice(pos, m.start));
      const title = labelFor ? escapeHTML(labelFor(m.rule)) : '';
      html += `<mark class="hl hl-${m.rule}" title="${title}">${escapeHTML(text.slice(m.start, m.end))}</mark>`;
      pos = m.end;
    });
    html += escapeHTML(text.slice(pos));
    return html.replace(/\n/g, '<br>');
  }

  function labelOf(id, lang) {
    const r = RULES.find(x => x.id === id) || STRUCT[id];
    if (!r) return id;
    return r.label[lang] || r.label.en;
  }

  global.FC = { RULES, STRUCT, analyze, highlight, escapeHTML, labelOf };
})(typeof window !== 'undefined' ? window : globalThis);
