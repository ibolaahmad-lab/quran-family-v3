/**
 * QURAN ULTIMATE v3.0 - PLATFORM EXTENSIONS ENGINE (REBUILT FOR 100% RELIABILITY)
 * Powers: Dedicated Panes for Tajweed, Dictionary, Khatm Planner,
 * Dhikr & Dua, Bookmarks, Universal Search, Tafsir Nami Book/PDF Reader,
 * Daily Verse, and Bottom Navigation Back Button.
 * Strictly Trilingual: German (DE), English (EN), Kurdish Sorani (KU).
 * Zero Persian UI text. Original Arabic text untouched.
 */

// ============================================================
// 1. CURATED AUTHENTIC QURANIC VERSES FOR DAILY INSPIRATION
// ============================================================
const AYAT_AL_KURSI_PARTS = [
  {
    start: 0,
    end: 7.2,
    arabic: "ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلۡحَىُّ ٱلۡقَيُّومُ ۚ",
    de: "Allah – es gibt keinen Gott außer Ihm, dem Lebendigen und Beständigen.",
    fa: "خداوند، هیچ معبودی جز او نیست؛ زنده و پایدار است؛",
    ku: "خوای گەورە هیچ پەرستراوێک نییە بێجگە لە ئەو، کە هەمیشە زیندووە و بەڕێوەبەرە؛",
    en: "Allah - there is no deity except Him, the Ever-Living, the Sustainer of all existence."
  },
  {
    start: 7.2,
    end: 12.8,
    arabic: "لَا تَأۡخُذُهُۥ سِنَةٌۭ وَلَا نَوۡمٌۭ ۚ",
    de: "Ihn überkommt weder Schlummer noch Schlaf.",
    fa: "نه خوابی سبک او را فرو می‌گیرد و نه خوابی سنگین؛",
    ku: "نە وەنەوز دەیگرێت و نە خەو؛",
    en: "Neither drowsiness overtakes Him nor sleep."
  },
  {
    start: 12.8,
    end: 19.4,
    arabic: "لَّهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلۡأَرۡضِ ۗ",
    de: "Ihm gehört (alles), was in den Himmeln und was auf der Erde ist.",
    fa: "از آنِ اوست آنچه در آسمان‌ها و آنچه در زمین است؛",
    ku: "هەرچی لە ئاسمانەکان و زەویدایە هەر بۆ ئەوە؛",
    en: "To Him belongs whatever is in the heavens and whatever is on the earth."
  },
  {
    start: 19.4,
    end: 26.2,
    arabic: "مَن ذَا ٱلَّذِى يَشۡفَعُ عِندَهُۥٓ إِلَّا بِإِذۡنِهِۦ ۚ",
    de: "Wer ist es denn, der bei Ihm Fürsprache einlegen könnte – außer mit Seiner Erlaubnis?",
    fa: "کیست که در نزد او، جز به فرمانش شفاعت کند؟",
    ku: "کێیە بتوانێت تکا بکات لەلای بەبێ مۆڵەتی خۆی؟",
    en: "Who is it that can intercede with Him except by His permission?"
  },
  {
    start: 26.2,
    end: 32.4,
    arabic: "يَعۡلَمُ مَا بَيۡنَ أَيۡدِيهِمۡ وَمَا خَلۡفَهُمۡ ۖ",
    de: "Er weiß, was vor ihnen und was hinter ihnen liegt,",
    fa: "گذشته و آینده بندگان را می‌داند؛",
    ku: "دەزانێت چی لەپێش و چی لەپاشیانە؛",
    en: "He knows what is before them and what will be after them,"
  },
  {
    start: 32.4,
    end: 38.8,
    arabic: "وَلَا يُحِيطُونَ بِشَىۡءٍۢ مِّنۡ عِلۡمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ",
    de: "sie aber umfassen nichts von Seinem Wissen – außer, was Er will.",
    fa: "و آنان به هیچ چیز از علم او احاطه ندارند مگر آنچه را خود بخواهد؛",
    ku: "و بەهیچ شتێک لە زانستی ئەو دەور نادرێت مەگەر بەوەی خۆی بیەوێت؛",
    en: "and they encompass not a thing of His knowledge except for what He wills."
  },
  {
    start: 38.8,
    end: 45.0,
    arabic: "وَسِعَ كُرۡسِيُّهُ ٱلسَّمَٰوَٰتِ وَٱلۡأَرۡضَ ۖ",
    de: "Sein Thronschemel umfasst die Himmel und die Erde,",
    fa: "تخت فرمانروایی او، آسمان‌ها و زمین را فرا گرفته؛",
    ku: "فەرمانڕەوایی و کورسییەکەی ئاسمانەکان و زەوی گرتووەتەوە؛",
    en: "His Kursi extends over the heavens and the earth,"
  },
  {
    start: 45.0,
    end: 52.5,
    arabic: "وَلَا يَـُٔودُهُۥ حِفۡظُهُمَا ۚ وَهُوَ ٱلۡعَلِىُّ ٱلۡعَظِيمُ",
    de: "und ihre Behütung beschwert Ihn nicht. Er ist der Erhabene und Allgewaltige.",
    fa: "و نگاهداری آن دو، بر او گران نمی‌آید؛ و او والامقام و بزرگ‌مرتبه است.",
    ku: "و پاراستنیان لێی گران نییە؛ و ئەو بەرز و پایەدار و گەورەیە.",
    en: "and their preservation tires Him not. And He is the Most High, the Most Great."
  }
];

const DAILY_QURAN_VERSES = [
  {
    surahNo: 2,
    ayahNo: 255,
    surahNameAr: "البقرة",
    surahNameDe: "Al-Baqarah",
    surahNameEn: "Al-Baqarah",
    surahNameKu: "بەقەرە",
    arabic: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    parts: AYAT_AL_KURSI_PARTS,
    de: "Allah – es gibt keinen Gott außer Ihm, dem Lebendigen, dem Beständigen.",
    en: "Allah - there is no deity except Him, the Ever-Living, the Sustainer of all existence.",
    ku: "خوای گەورە ئەو زاتەیە کە هیچ پەرستراوێک نییە شایستەی پەرستن بێت تەنها ئەو نەبێت...",
    fa: "خداوند، هیچ معبودی جز او نیست؛ زنده و پایدار است...",
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/002255.mp3"
  },
{
    surahNo: 94,
    ayahNo: 5,
    surahNameAr: "الشرح",
    surahNameDe: "Al-Inshirah",
    surahNameEn: "Ash-Sharh",
    surahNameKu: "شەرح",
    arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا",
    de: "Gewiss, mit der Erschwernis gibt es Erleichterung. Gewiss, mit der Erschwernis gibt es Erleichterung.",
    en: "For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.",
    ku: "بێگومان لەگەڵ هەموو تەنگانەیەکدا دڵنیابە فراوانی و ئاسانییەک هەیە.",
    fa: "مسلماً با هر سختی، آسانی است؛ آری مسلماً با هر سختی، آسانی است.",
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/094005.mp3"
  },
  {
    surahNo: 3,
    ayahNo: 190,
    surahNameAr: "آل عمران",
    surahNameDe: "Al-Imran",
    surahNameEn: "Ali 'Imran",
    surahNameKu: "ئالی عیمران",
    arabic: "إِنَّ فِي خَلْقِ السَّمَاوَاتِ وَالْأَرْضِ وَاخْتِلَافِ اللَّيْلِ وَالنَّهَارِ لَآيَاتٍ لِّأُولِي الْأَلْبَابِ",
    de: "In der Schöpfung der Himmel und der Erde und dem Wechsel von Nacht und Tag liegen wahrlich Zeichen für diejenigen, die Verstand besitzen.",
    en: "Indeed, in the creation of the heavens and the earth and the alternation of the night and the day are signs for those of understanding.",
    ku: "بێگومان لە دروستکردنی ئاسمانەکان و زەویدا، و لە هاتووچۆ و جیاوازی شەو و ڕۆژدا، بەڵگەی زۆر گەورە هەیە بۆ خاوەن بیروهۆشەکان.",
    fa: "مسلماً در آفرینش آسمان‌ها و زمین، و آمد و رفت شب و روز، نشانه‌های روشنی برای خردمندان است.",
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/003190.mp3"
  },
  {
    surahNo: 39,
    ayahNo: 53,
    surahNameAr: "الزمر",
    surahNameDe: "Az-Zumar",
    surahNameEn: "Az-Zumar",
    surahNameKu: "زومەر",
    arabic: "قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا",
    de: "Sprich: O meine Diener, die ihr euch gegen eure eigenen Seelen vergangen habt, verzweifelt nicht an Allahs Barmherzigkeit! Gewiss, Allah vergibt alle Sünden.",
    en: "Say, 'O My servants who have transgressed against themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins.'",
    ku: "ئەی پێغەمبەر بڵێ: ئەی بەندەکانم ئەوانەی کە لەسەر خۆتان زیاده‌ڕۆییتان کردووە، لە رەحمەتی خودا بێ‌هیوا مەبن، بێگومان خودا لە هەموو تاوانەکان خۆش دەبێت.",
    fa: "بگو: ای بندگان من که بر خویشتن زیاده‌روی روا داشته‌اید! از رحمت خداوند نومید نشوید که خدا همه گناهان را می‌آمرزد.",
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/039053.mp3"
  },
  {
    surahNo: 2,
    ayahNo: 152,
    surahNameAr: "البقرة",
    surahNameDe: "Al-Baqarah",
    surahNameEn: "Al-Baqarah",
    surahNameKu: "بەقەرە",
    arabic: "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ",
    de: "So gedenkt Meiner, damit Ich eurer gedenke; und seid Mir dankbar und seid nicht undankbar!",
    en: "So remember Me; I will remember you. And be grateful to Me and do not deny Me.",
    ku: "کەواتە یادی من بکەن تا منیش یادی ئێوە بکەم، و سوپاسگوزاری من بن و سپڵەیی بەرامبەرم مەکەن.",
    fa: "پس به یاد من باشید تا به یاد شما باشم؛ و مرا شکر گویید و ناسپاسی نکنید.",
    audioUrl: "https://everyayah.com/data/Alafasy_128kbps/002152.mp3"
  }
];

// ============================================================
// 5. GLOBAL STATE & INITIALIZATION
// ============================================================
var dailyVerseIndex = 0;
currentDhikrIndex = 0;
currentDhikrCounter = 0;

var currentDedicatedNamiVol = window.currentDedicatedNamiVol = 1;
var currentDedicatedNamiPage = window.currentDedicatedNamiPage = 1;
const DEDICATED_NAMI_VOLS = {
  1: { maxPage: 576, file: 'TafsirNami_PDFs/tafsir_nami_vol1.pdf', surahs: [1, 9] },
  2: { maxPage: 496, file: 'TafsirNami_PDFs/tafsir_nami_vol2.pdf', surahs: [10, 28] },
  3: { maxPage: 646, file: 'TafsirNami_PDFs/tafsir_nami_vol3.pdf', surahs: [29, 114] }
};

function initQuranUltimate() {
  const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 1000 / 60 / 60 / 24);
  dailyVerseIndex = dayOfYear % DAILY_QURAN_VERSES.length;
  renderDailyVerseCard();
  renderContinueReadingCard();
  renderPersonalProgressCard();
}

// ============================================================
// 6. DAILY QURAN VERSE CARD (AUTHENTIC MUSHAF FONT & MULTILINGUAL TYPOGRAPHY)
// ============================================================
let dailyVerseAudioObj = null;
let currentVersePartIdx = 0;

function updateDailyVerseDots(activeIdx, totalParts) {
  const dotsContainer = document.getElementById('dailyVerseDots');
  if (!dotsContainer) return;
  if (!totalParts || totalParts <= 1) {
    dotsContainer.style.display = 'none';
    return;
  }
  dotsContainer.style.display = 'flex';
  let dotsHtml = '';
  for (let i = 0; i < totalParts; i++) {
    const isActive = (i === activeIdx);
    const width = isActive ? '14px' : '5px';
    const bg = isActive ? '#fbbf24' : 'rgba(255, 255, 255, 0.22)';
    dotsHtml += '<span class="dv-dot" style="width: ' + width + '; height: 3.5px; border-radius: 2px; background: ' + bg + '; transition: all 0.3s ease;"></span>';
  }
  dotsContainer.innerHTML = dotsHtml;
}

function applyTranslationTypography(transElem, lang) {
  if (!transElem) return;
  if (lang === 'de' || lang === 'en') {
    transElem.style.fontFamily = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    transElem.style.fontSize = '0.88rem';
    transElem.style.fontWeight = '600';
    transElem.style.letterSpacing = '0.2px';
    transElem.style.lineHeight = '1.55';
    transElem.style.direction = 'ltr';
    transElem.style.textAlign = 'center';
  } else {
    transElem.style.fontFamily = "var(--kurdish-font), 'Kurdish Font', 'Noto Kufi Arabic', sans-serif";
    transElem.style.fontSize = '0.94rem';
    transElem.style.fontWeight = '500';
    transElem.style.letterSpacing = '0.2px';
    transElem.style.lineHeight = '1.7';
    transElem.style.direction = 'rtl';
    transElem.style.textAlign = 'center';
  }
}

function renderFullDailyVerse(v, partIdx = 0) {
  const textElem = document.getElementById('dailyVerseArabic');
  const transElem = document.getElementById('dailyVerseTranslation');
  if (!v) return;

  const lang = window.currentAppLanguage || 'fa';
  applyTranslationTypography(transElem, lang);

  if (v.parts && v.parts.length > 0) {
    currentVersePartIdx = Math.max(0, Math.min(partIdx, v.parts.length - 1));
    const p = v.parts[currentVersePartIdx];
    if (textElem) {
      textElem.innerHTML = p.arabic;
      textElem.style.fontFamily = "'KFGQPC Uthman Taha Naskh', 'UthmanicHafs', 'UthmanicHafs1Ver18', 'Amiri Quran', serif";
      textElem.style.fontFeatureSettings = "'cv01', 'ss01', 'kern', 'liga'";
      textElem.style.webkitFontFeatureSettings = "'cv01', 'ss01', 'kern', 'liga'";
      textElem.style.textShadow = '0 1px 3px rgba(0, 0, 0, 0.9)';
      textElem.style.color = '#fde68a';
    }
    if (transElem) {
      let tr = p.fa || p.de;
      if (lang === 'ku') tr = p.ku;
      else if (lang === 'en') tr = p.en;
      else if (lang === 'de') tr = p.de;
      transElem.innerHTML = tr;
    }
    updateDailyVerseDots(currentVersePartIdx, v.parts.length);
  } else {
    if (textElem) {
      textElem.innerHTML = v.arabic;
      textElem.style.fontFamily = "'KFGQPC Uthman Taha Naskh', 'UthmanicHafs', 'UthmanicHafs1Ver18', 'Amiri Quran', serif";
      textElem.style.fontFeatureSettings = "'cv01', 'ss01', 'kern', 'liga'";
      textElem.style.webkitFontFeatureSettings = "'cv01', 'ss01', 'kern', 'liga'";
      textElem.style.textShadow = '0 1px 3px rgba(0, 0, 0, 0.9)';
      textElem.style.color = '#fde68a';
    }
    if (transElem) {
      let tr = v.fa || v.de;
      if (lang === 'ku') tr = v.ku;
      else if (lang === 'en') tr = v.en;
      else if (lang === 'de') tr = v.de;
      transElem.innerHTML = tr;
    }
    updateDailyVerseDots(0, 0);
  }
}

function renderDailyVerseCard() {
  if (activeRandomVerse) {
    renderFullDailyVerse(activeRandomVerse, currentVersePartIdx);
    return;
  }
  const v = getCurrentDailyVerse();
  if (!v) return;
  renderFullDailyVerse(v, currentVersePartIdx);
}

function stopDailyVerseAudio() {
  if (dailyVerseAudioObj) {
    dailyVerseAudioObj.pause();
    dailyVerseAudioObj.currentTime = 0;
  }
  const cardEl = document.getElementById('sacredDailyAyahCard');
  if (cardEl) {
    cardEl.style.borderColor = 'rgba(251, 191, 36, 0.28)';
    cardEl.style.boxShadow = '0 12px 30px -8px rgba(0, 0, 0, 0.75)';
  }
  const v = getCurrentDailyVerse();
  currentVersePartIdx = 0;
  if (v) renderFullDailyVerse(v, 0);
}
window.stopDailyVerseAudio = stopDailyVerseAudio;

function toggleDailyVerseAudio() {
  const v = getCurrentDailyVerse();
  if (!v || !v.audioUrl) return;

  if (!dailyVerseAudioObj) {
    dailyVerseAudioObj = new Audio();
    dailyVerseAudioObj.id = 'dailyVerseAudioPlayer';
  }

  const cardEl = document.getElementById('sacredDailyAyahCard');

  if (!dailyVerseAudioObj.paused && dailyVerseAudioObj.src === v.audioUrl) {
    dailyVerseAudioObj.pause();
    if (cardEl) {
      cardEl.style.borderColor = 'rgba(251, 191, 36, 0.28)';
      cardEl.style.boxShadow = '0 12px 30px -8px rgba(0, 0, 0, 0.75)';
    }
  } else {
    dailyVerseAudioObj.src = v.audioUrl;
    dailyVerseAudioObj.play().catch(e => console.log('Audio notice:', e));
    if (cardEl) {
      cardEl.style.borderColor = 'rgba(16, 185, 129, 0.7)';
      cardEl.style.boxShadow = '0 16px 40px -8px rgba(16, 185, 129, 0.4), inset 0 1px 2px rgba(255, 255, 255, 0.15)';
    }

    // Synchronize natural recitation phrases seamlessly with audio
    dailyVerseAudioObj.ontimeupdate = () => {
      if (!v.parts || v.parts.length <= 1) return;
      const t = dailyVerseAudioObj.currentTime || 0;
      const dur = dailyVerseAudioObj.duration && !isNaN(dailyVerseAudioObj.duration) ? dailyVerseAudioObj.duration : (v.parts.length * 5);
      
      let matchedIdx = 0;
      // If parts have explicit start timestamps (like Ayat al-Kursi)
      if (v.parts[0].start !== undefined) {
        for (let i = 0; i < v.parts.length; i++) {
          if (t >= v.parts[i].start) {
            matchedIdx = i;
          }
        }
      } else {
        // Auto-distributed parts based on audio progress
        const partDur = dur / v.parts.length;
        matchedIdx = Math.min(v.parts.length - 1, Math.floor(t / partDur));
      }

      if (matchedIdx !== currentVersePartIdx) {
        currentVersePartIdx = matchedIdx;
        const textElem = document.getElementById('dailyVerseArabic');
        const transElem = document.getElementById('dailyVerseTranslation');
        const lang = window.currentAppLanguage || 'fa';

        if (textElem) {
          textElem.style.opacity = '0';
          textElem.style.transform = 'translateY(2px)';
          setTimeout(() => {
            textElem.innerHTML = v.parts[currentVersePartIdx].arabic;
            textElem.style.opacity = '1';
            textElem.style.transform = 'translateY(0)';
          }, 120);
        }
        if (transElem) {
          transElem.style.opacity = '0';
          setTimeout(() => {
            applyTranslationTypography(transElem, lang);
            let tr = v.parts[currentVersePartIdx].fa || v.parts[currentVersePartIdx].de;
            if (lang === 'ku') tr = v.parts[currentVersePartIdx].ku;
            else if (lang === 'en') tr = v.parts[currentVersePartIdx].en;
            else if (lang === 'de') tr = v.parts[currentVersePartIdx].de;
            transElem.innerHTML = tr;
            transElem.style.opacity = '1';
          }, 120);
        }
        updateDailyVerseDots(currentVersePartIdx, v.parts.length);
      }
    };

    dailyVerseAudioObj.onended = () => {
      stopDailyVerseAudio();
    };
  }
}
window.toggleDailyVerseAudio = toggleDailyVerseAudio;
function playDailyVerseAudio() {
  toggleDailyVerseAudio();
}
window.playDailyVerseAudio = playDailyVerseAudio;

function bookmarkDailyVerse() {
  const v = getCurrentDailyVerse();
  if (!v) return;

  let bookmarks = [];
  try {
    bookmarks = JSON.parse(localStorage.getItem('quran_bookmarks') || '[]');
  } catch (e) { bookmarks = []; }

  const exists = bookmarks.some(b => b.surahNo === v.surahNo && b.ayahNo === v.ayahNo);
  if (!exists) {
    bookmarks.push({
      surahNo: v.surahNo,
      ayahNo: v.ayahNo,
      surahName: v.surahNameDe,
      arabic: v.arabic,
      savedAt: new Date().toISOString()
    });
    localStorage.setItem('quran_bookmarks', JSON.stringify(bookmarks));
    alert(window.t ? (window.t('bookmarks_title') + ': Vers gemerkt!') : 'Vers zu Lesezeichen hinzugefügt!');
  } else {
    alert('Dieser Vers ist bereits in den Lesezeichen gespeichert.');
  }
}

function copyDailyVerse() {
  const v = getCurrentDailyVerse();
  if (!v) return;
  const lang = window.currentAppLanguage || 'fa';
  let tr = v.fa || v.de;
  if (lang === 'ku') tr = v.ku;
  else if (lang === 'en') tr = v.en;
  else if (lang === 'de') tr = v.de;

  const textToCopy = v.arabic + '\n' + tr + '\n(' + v.surahNameDe + ' ' + v.surahNo + ':' + v.ayahNo + ')';
  navigator.clipboard.writeText(textToCopy).then(() => {
    alert('Vers kopiert!');
  }).catch(() => {
    prompt('Vers kopieren:', textToCopy);
  });
}


// ============================================================

// ============================================================
// SMART VERSE SPLITTER (ENSURES TRANSLATIONS NEVER EXCEED 2 LINES)
// ============================================================
function splitTextIntoPhrases(text, maxWords) {
  if (!text) return [];
  text = text.trim();
  const words = text.split(/\s+/);
  if (words.length <= maxWords) return [text];

  const phrases = [];
  let current = [];

  for (let i = 0; i < words.length; i++) {
    current.push(words[i]);
    const w = words[i];
    const isPunct = w.endsWith('.') || w.endsWith(';') || w.endsWith('–') || w.endsWith(':') || w.endsWith('،') || w.endsWith('؛') || w.endsWith('ۚ') || w.endsWith('ۗ') || w.endsWith('ۖ');
    if ((isPunct && current.length >= 6) || current.length >= maxWords) {
      phrases.push(current.join(' '));
      current = [];
    }
  }
  if (current.length > 0) {
    if (phrases.length > 0 && current.length < 4) {
      phrases[phrases.length - 1] += ' ' + current.join(' ');
    } else {
      phrases.push(current.join(' '));
    }
  }
  return phrases;
}

function buildAutoPartsForVerse(arabicText, germanText, kurdishText, persianText) {
  const arPhrases = splitTextIntoPhrases(arabicText, 11);
  const dePhrases = splitTextIntoPhrases(germanText, 13);
  const kuPhrases = splitTextIntoPhrases(kurdishText, 12);
  const faPhrases = splitTextIntoPhrases(persianText, 12);

  const maxParts = Math.max(arPhrases.length, dePhrases.length, kuPhrases.length, faPhrases.length);
  if (maxParts <= 1) return null; // Fits naturally in 1-2 lines, no splitting needed!

  const parts = [];
  for (let i = 0; i < maxParts; i++) {
    const arIdx = Math.min(i, arPhrases.length - 1);
    const deIdx = Math.min(i, dePhrases.length - 1);
    const kuIdx = Math.min(i, kuPhrases.length - 1);
    const faIdx = Math.min(i, faPhrases.length - 1);

    parts.push({
      arabic: arPhrases[arIdx] || arabicText,
      de: dePhrases[deIdx] || germanText,
      ku: kuPhrases[kuIdx] || kurdishText,
      fa: faPhrases[faIdx] || persianText,
      en: dePhrases[deIdx] || germanText
    });
  }
  return parts;
}

// DYNAMIC QURAN VERSE EXTRACTOR & SHUFFLER
// ============================================================
function getRandomVerseFromEntireQuran() {
  if (typeof QURAN_ALL_PAGES !== 'undefined') {
    // Pick a random page between 1 and 604
    const randPage = Math.floor(Math.random() * 604) + 1;
    const pageVerses = QURAN_ALL_PAGES[randPage];
    if (pageVerses && pageVerses.length > 0) {
      const v = pageVerses[Math.floor(Math.random() * pageVerses.length)];
      if (v && v.ar) {
        const sPadded = String(v.surahNum).padStart(3, '0');
        const aPadded = String(v.num).padStart(3, '0');

        // Look up Kurdish translation from complete KURDISH_TAFSIR_DATA
        let kurdishText = '';
        if (typeof KURDISH_TAFSIR_DATA !== 'undefined' && KURDISH_TAFSIR_DATA[v.surahNum]) {
          kurdishText = KURDISH_TAFSIR_DATA[v.surahNum][v.num] || '';
        }
        if (!kurdishText && v.ku) kurdishText = v.ku;

        const germanText = v.de || '';
        const arabicText = v.ar || '';
        const persianText = kurdishText || germanText;

        // Automatically split into parts if long, to ensure it never exceeds 2 lines!
        const autoParts = buildAutoPartsForVerse(arabicText, germanText, kurdishText, persianText);

        return {
          surahNo: v.surahNum,
          ayahNo: v.num,
          surahNameAr: v.surahAr || '',
          arabic: arabicText,
          de: germanText,
          en: germanText,
          fa: persianText,
          ku: kurdishText,
          audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/' + sPadded + aPadded + '.mp3',
          parts: autoParts
        };
      }
    }
  }
  return null;
}

let activeRandomVerse = null;

function getCurrentDailyVerse() {
  return activeRandomVerse || DAILY_QURAN_VERSES[dailyVerseIndex] || DAILY_QURAN_VERSES[0];
}


function shuffleNextDailyVerse(btnEl) {
  if (btnEl) {
    const icon = btnEl.querySelector('i');
    if (icon) {
      icon.style.transition = 'transform 0.4s ease';
      icon.style.transform = 'rotate(360deg)';
      setTimeout(() => {
        icon.style.transition = 'none';
        icon.style.transform = 'rotate(0deg)';
      }, 420);
    }
  }

  stopDailyVerseAudio();

  // If user clicks, either cycle through curated inspiring verses OR pick a new verse from entire Quran
  // We cycle through DAILY_QURAN_VERSES and also occasionally draw from entire Quran
  dailyVerseIndex = (dailyVerseIndex + 1);
  if (dailyVerseIndex >= DAILY_QURAN_VERSES.length) {
    const randomV = getRandomVerseFromEntireQuran();
    if (randomV) {
      activeRandomVerse = randomV;
      renderFullDailyVerse(randomV, 0);
      return;
    } else {
      dailyVerseIndex = 0;
    }
  }

  activeRandomVerse = null;
  currentVersePartIdx = 0;
  renderDailyVerseCard();
}
window.shuffleNextDailyVerse = shuffleNextDailyVerse;

function nextDailyVerse() {
  dailyVerseIndex = (dailyVerseIndex + 1) % DAILY_QURAN_VERSES.length;
  stopDailyVerseAudio();
  renderDailyVerseCard();
}

// ============================================================
// 7. CONTINUE READING & PERSONAL STATS
// ============================================================
function renderContinueReadingCard() {
  let savedPos = null;
  try {
    savedPos = JSON.parse(localStorage.getItem('quran_last_position') || 'null');
  } catch (e) {}

  if (!savedPos) {
    const p = parseInt(localStorage.getItem('quran_current_page') || '1', 10);
    const s = parseInt(localStorage.getItem('quran_current_surah') || '1', 10);
    savedPos = { page: p, surah: s, ayah: 1 };
  }

  const curLang = localStorage.getItem('quran_app_language') || (typeof state !== 'undefined' && state.lang) || 'de';
  const isKu = (curLang === 'ku');

  const surahs = (typeof ALL_114_SURAHS !== 'undefined' ? ALL_114_SURAHS : (window.ALL_114_SURAHS || []));
  const sObj = (surahs && surahs[savedPos.surah - 1]) || { arabic: "الفاتحة", germanMeaning: "Die Eröffnung", versesCount: 7 };
  const juz = Math.min(30, Math.max(1, Math.ceil(savedPos.page / 20)));

  const titleEl = document.getElementById('continueSurahName');
  const detailsEl = document.getElementById('continueReadingDetails');
  const juzBadgeEl = document.getElementById('continueJuzBadge');
  const barEl = document.getElementById('continueReadingBar');

  if (titleEl) {
    titleEl.textContent = isKu ? `سوورەتی ${sObj.arabic || 'الفاتحة'}` : `سورة ${sObj.arabic || 'الفاتحة'}`;
  }
  if (detailsEl) {
    detailsEl.textContent = isKu 
      ? `لاپەڕە ${savedPos.page} · ئایەتی ${savedPos.ayah || 1}`
      : `Seite ${savedPos.page} · Vers ${savedPos.ayah || 1}`;
  }
  if (juzBadgeEl) {
    juzBadgeEl.textContent = isKu ? `بەشی ${juz}` : `Juz ${juz}`;
  }

  // Update Dynamic Bilingual Labels for the Twin Stickers
  const readHeader = document.getElementById('stickerReadHeaderLabel');
  if (readHeader) {
    const span = readHeader.querySelector('span');
    if (span) span.textContent = isKu ? 'خوێندنەوە' : 'WEITERLESEN';
  }

  const readAction = document.getElementById('stickerReadActionLabel');
  if (readAction) {
    readAction.textContent = isKu ? 'موسحەف ➔' : 'Muṣḥaf ➔';
  }

  const hifzHeader = document.getElementById('stickerHifzHeaderLabel');
  if (hifzHeader) {
    const span = hifzHeader.querySelector('span');
    if (span) span.textContent = isKu ? 'حفز و خەتم' : 'HIFZ & KHATM';
  }

  const hifzAction = document.getElementById('stickerHifzActionLabel');
  if (hifzAction) {
    hifzAction.textContent = isKu ? 'ستۆدیۆی لەبەرکردن ➔' : 'Hifz Studio ➔';
  }

  const hifzTitle = document.getElementById('stickerHifzFortschrittTitle');
  if (hifzTitle) {
    hifzTitle.textContent = isKu ? 'پێشکەوتن' : 'Fortschritt';
  }

  const hifzSub = document.getElementById('stickerHifzSubLabel');
  if (hifzSub) {
    hifzSub.textContent = isKu ? 'لەبەرکراو و خوێندراوە' : 'Gelernt & Gelesen';
  }

  // Calculate Hifz / Khatm Completion Percentage & Update Radial Ring
  let hifzCount = 0;
  try {
    if (typeof getAllMemorizedVerses === 'function') {
      hifzCount = getAllMemorizedVerses().length;
    } else {
      for (let k of Object.keys(localStorage)) {
        if (k.startsWith('hifz_')) {
          const obj = JSON.parse(localStorage.getItem(k) || '{}');
          hifzCount += Object.values(obj).filter(Boolean).length;
        }
      }
    }
  } catch (e) {}

  let khatmPage = 1;
  try {
    const kObj = JSON.parse(localStorage.getItem('quran_simple_khatm_v4') || localStorage.getItem('quran_simple_khatm_v1') || '{}');
    if (kObj && kObj.currentPage) {
      khatmPage = parseInt(kObj.currentPage, 10) || 1;
    } else if (typeof simpleKhatm !== 'undefined' && simpleKhatm.currentPage) {
      khatmPage = parseInt(simpleKhatm.currentPage, 10) || 1;
    } else {
      khatmPage = savedPos ? (savedPos.page || 1) : 1;
    }
  } catch (e) {}

  const readPages = Math.max(0, khatmPage - 1);
  const khatmPct = (readPages / 604) * 100;
  const hifzPct = (hifzCount / 6236) * 100;
  const overallPct = Math.min(100, Math.max(0, parseFloat((khatmPct > hifzPct ? khatmPct : hifzPct).toFixed(1))));

  const pctEl = document.getElementById('homeHeroHifzPercent');
  if (pctEl) {
    pctEl.textContent = overallPct.toFixed(1) + '%';
  }

  const ringEl = document.getElementById('homeHeroHifzGaugeRing');
  if (ringEl) {
    const offset = Math.max(0, 100 - overallPct);
    ringEl.style.strokeDashoffset = offset;
  }

  const pagesBadge = document.getElementById('stickerHifzPagesBadge');
  if (pagesBadge) {
    pagesBadge.textContent = isKu 
      ? `${readPages} / ٦٠٤ ل.` 
      : `${readPages} / 604 S.`;
  }

  if (barEl) {
    barEl.style.width = overallPct + '%';
  }
}
window.renderContinueReadingCard = renderContinueReadingCard;

function resumeLastReadingPosition() {
  let savedPos = null;
  try {
    savedPos = JSON.parse(localStorage.getItem('quran_last_position') || 'null');
  } catch (e) {}

  const targetPage = savedPos ? (savedPos.page || 1) : parseInt(localStorage.getItem('quran_current_page') || '1', 10);
  const targetSurah = savedPos ? (savedPos.surah || 1) : parseInt(localStorage.getItem('quran_current_surah') || '1', 10);

  if (typeof switchMainTab === 'function') {
    switchMainTab('mushaf');
  }
  if (typeof jumpToPage === 'function') {
    jumpToPage(targetPage);
  } else if (typeof loadPage === 'function') {
    loadPage(targetPage);
  }
  if (typeof renderInteractiveMushaf === 'function') {
    setTimeout(() => {
      renderInteractiveMushaf();
    }, 100);
  }
  if (typeof showToast === 'function') {
    showToast(`📖 Muṣḥaf Seite ${targetPage} geöffnet`);
  }
}
window.resumeLastReadingPosition = resumeLastReadingPosition;

window.renderMushafPageDirect = function(targetPage, targetSurah) {
  if (typeof jumpToPage === 'function') {
    jumpToPage(targetPage || 1);
  } else if (typeof loadPage === 'function') {
    loadPage(targetPage || 1);
  }
  if (typeof renderInteractiveMushaf === 'function') {
    renderInteractiveMushaf();
  }
};

function renderPersonalProgressCard() {
  let memorizedCount = 0;
  try {
    const raw = localStorage.getItem('memorized_verses');
    if (raw) {
      const parsed = JSON.parse(raw);
      memorizedCount = Array.isArray(parsed) ? parsed.length : (typeof parsed === 'object' ? Object.keys(parsed).length : 0);
    }
  } catch (e) {}

  let streak = parseInt(localStorage.getItem('quran_study_streak') || '1', 10);
  if (isNaN(streak) || streak < 1) streak = 1;

  const countEl = document.getElementById('personalMemorizedCount');
  const pctEl = document.getElementById('personalMemorizedPct');
  const streakEl = document.getElementById('personalStreakCount');

  const totalVerses = 6236;
  const pct = ((memorizedCount / totalVerses) * 100).toFixed(1);

  if (countEl) countEl.textContent = `${memorizedCount} / ${totalVerses}`;
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (streakEl) streakEl.textContent = `${streak} 🔥`;
}

// ============================================================
// 8. DEDICATED PANE 1: TAJWEED ACADEMY
// ============================================================
function renderDedicatedTajweed() {
  const container = document.getElementById('tajweedLessonsDedicatedContainer');
  if (!container) return;

  const lang = window.currentAppLanguage || 'de';
  container.innerHTML = TAJWEED_LESSONS.map((lesson) => {
    const title = lang === 'ku' ? lesson.titleKu : (lang === 'en' ? lesson.titleEn : lesson.titleDe);
    const rule = lang === 'ku' ? lesson.ruleKu : (lang === 'en' ? lesson.ruleEn : lesson.ruleDe);

    const examplesHtml = lesson.examples.map(ex => {
      const note = lang === 'ku' ? ex.noteKu : (lang === 'en' ? ex.noteEn : ex.noteDe);
      return `
        <div style="background: rgba(212, 175, 55, 0.08); border-right: 3px solid var(--gold-primary); padding: 8px 12px; border-radius: 8px; margin-top: 6px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-family: var(--quran-font); font-size: 1.3rem; color: #fef08a;">${ex.ar}</span>
          <span style="font-size: 0.8rem; color: #cbd5e1;">${note}</span>
        </div>
      `;
    }).join('');

    return `
      <div class="tajweed-card" style="background: rgba(18, 14, 11, 0.9); border: 1.5px solid var(--gold-border); border-radius: 14px; padding: 14px; box-shadow: 0 4px 14px rgba(0,0,0,0.3);">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
          <div style="width: 36px; height: 36px; border-radius: 10px; background: rgba(16, 185, 129, 0.15); display: flex; align-items: center; justify-content: center; color: #34d399; font-size: 1.1rem;">
            <i class="fa-solid ${lesson.icon}"></i>
          </div>
          <h3 style="margin: 0; font-size: 1rem; font-weight: 800; color: var(--gold-light);">${title}</h3>
        </div>
        <p style="margin: 0 0 10px; font-size: 0.84rem; color: #cbd5e1; line-height: 1.5;">${rule}</p>
        <div style="margin-top: 8px;">
          <div style="font-size: 0.74rem; font-weight: 700; color: var(--gold-primary); text-transform: uppercase;">Beispiele / نموونەکان:</div>
          ${examplesHtml}
        </div>
      </div>
    `;
  }).join('');
}

// ============================================================
// 9. DEDICATED PANE 2: QURAN DICTIONARY
// ============================================================
function renderDedicatedDictionary(query) {
  const container = document.getElementById('dictionaryDedicatedContainer') ||
                    document.getElementById('dictionaryWordsDedicatedContainer') ||
                    document.getElementById('quranDictionaryListContainer');
  if (!container) return;

  const q = (query || '').toLowerCase().trim();
  const lang = window.currentAppLanguage || 'de';

  const filtered = QURAN_KEY_WORDS.filter(item => {
    if (!q) return true;
    return item.ar.includes(q) ||
           item.translit.toLowerCase().includes(q) ||
           item.de.toLowerCase().includes(q) ||
           item.en.toLowerCase().includes(q) ||
           item.ku.toLowerCase().includes(q) ||
           (item.root && item.root.includes(q));
  });

  const countBadge = document.getElementById('dictionaryWordCountBadge');
  if (countBadge) {
    countBadge.textContent = filtered.length + ' / ' + QURAN_KEY_WORDS.length;
  }

  if (filtered.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 28px; color: #94a3b8; font-size: 0.9rem;">Keine Wörter gefunden für "' + q + '".</div>';
    return;
  }

  container.innerHTML = filtered.map(w => {
    const meaning = lang === 'ku'
      ? (w.ku || w.de)
      : (lang === 'en' ? (w.en || '<span style="color: #94a3b8; font-style: italic;">English translation not yet available.</span>') : w.de);
    return `
      <div style="background: rgba(18, 14, 11, 0.88); border: 1px solid rgba(229, 184, 76, 0.2); border-radius: 14px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: center; transition: all 0.2s; box-shadow: 0 4px 12px rgba(0,0,0,0.25);">
        <div>
          <div style="display: flex; align-items: baseline; gap: 8px;">
            <span style="font-family: var(--quran-font); font-size: 1.55rem; color: var(--gold-light); font-weight: bold;">${w.ar}</span>
            <span style="font-size: 0.84rem; color: #94a3b8; font-weight: 600;">[${w.translit}]</span>
          </div>
          <div style="font-size: 0.9rem; color: #f1f5f9; font-weight: 600; margin-top: 4px;">${meaning}</div>
        </div>
        <div style="text-align: right; flex-shrink: 0;">
          <span style="background: rgba(229, 184, 76, 0.18); color: var(--gold-primary); font-size: 0.78rem; font-weight: 800; padding: 3px 10px; border-radius: 12px; border: 1px solid rgba(229, 184, 76, 0.3);">${w.freq}</span>
          <div style="font-size: 0.74rem; color: #64748b; margin-top: 4px; font-weight: 700;">Wurzel: ${w.root}</div>
        </div>
      </div>
    `;
  }).join('');
}

// ============================================================

// ============================================================
// 10. ADVANCED KHATM-KORANPLANER ENGINE (MODERN & RELIABLE)
// ============================================================
const khatmState = {
  totalDays: 30,
  currentDay: 1,
  startPageToday: 1,
  endPageToday: 21,
  pagesPerDay: 21,
  juzPerDay: '1.1',
  completedDays: []
};

function loadKhatmState() {
  try {
    const saved = JSON.parse(localStorage.getItem('quran_khatm_data') || '{}');
    if (saved.totalDays && saved.totalDays >= 5) khatmState.totalDays = parseInt(saved.totalDays, 10);
    if (saved.currentDay && saved.currentDay >= 1) khatmState.currentDay = parseInt(saved.currentDay, 10);
    if (Array.isArray(saved.completedDays)) khatmState.completedDays = saved.completedDays;
  } catch(e) {}
  recalcKhatmMath();
}

function saveKhatmState() {
  try {
    localStorage.setItem('quran_khatm_data', JSON.stringify({
      totalDays: khatmState.totalDays,
      currentDay: khatmState.currentDay,
      completedDays: khatmState.completedDays
    }));
  } catch(e) {}
}

function recalcKhatmMath() {
  const totalPages = 604;
  khatmState.pagesPerDay = Math.ceil(totalPages / khatmState.totalDays);
  khatmState.juzPerDay = (khatmState.pagesPerDay / 20).toFixed(1);
  
  khatmState.startPageToday = Math.max(1, Math.min(604, (khatmState.currentDay - 1) * khatmState.pagesPerDay + 1));
  khatmState.endPageToday = Math.max(1, Math.min(604, khatmState.currentDay * khatmState.pagesPerDay));
}

function setKhatmDays(days) {
  khatmState.totalDays = Math.max(5, Math.min(365, parseInt(days, 10) || 30));
  if (khatmState.currentDay > khatmState.totalDays) {
    khatmState.currentDay = khatmState.totalDays;
  }
  recalcKhatmMath();
  saveKhatmState();
  updateDedicatedKhatm();
}
window.setKhatmDays = setKhatmDays;

function stepKhatmDay(delta) {
  const next = khatmState.currentDay + delta;
  if (next >= 1 && next <= khatmState.totalDays) {
    khatmState.currentDay = next;
    recalcKhatmMath();
    saveKhatmState();
    updateDedicatedKhatm();
  }
}
window.stepKhatmDay = stepKhatmDay;

function updateDedicatedKhatm() {
  loadKhatmState();
  
  const daysInput = document.getElementById('dedicatedKhatmDaysInput');
  if (daysInput && document.activeElement !== daysInput) {
    daysInput.value = khatmState.totalDays;
  }

  // Update button active states for presets (30, 60, 90, 180)
  [30, 60, 90, 180].forEach(d => {
    const btn = document.getElementById('khatmPresetBtn_' + d);
    if (btn) {
      const active = (khatmState.totalDays === d);
      btn.style.background = active ? 'var(--gold-primary)' : 'rgba(229,184,76,0.1)';
      btn.style.color = active ? '#000' : '#fff';
      btn.style.borderColor = active ? 'var(--gold-primary)' : 'var(--gold-border)';
    }
  });

  const resPagesEl = document.getElementById('dedicatedKhatmPagesResult');
  const resJuzEl = document.getElementById('dedicatedKhatmJuzResult');
  if (resPagesEl) resPagesEl.textContent = `${khatmState.pagesPerDay} Seiten / Tag`;
  if (resJuzEl) resJuzEl.textContent = `~ ${khatmState.juzPerDay} Juz / Tag`;

  // Daily tracker cards
  const curDayBadge = document.getElementById('khatmCurrentDayBadge');
  if (curDayBadge) curDayBadge.textContent = `Tag ${khatmState.currentDay} von ${khatmState.totalDays}`;

  const todayRangeEl = document.getElementById('khatmTodayPageRange');
  if (todayRangeEl) {
    todayRangeEl.textContent = `Seite ${khatmState.startPageToday} bis ${khatmState.endPageToday}`;
  }

  const pagesReadCount = Math.min(604, (khatmState.currentDay - 1) * khatmState.pagesPerDay);
  const percent = Math.min(100, Math.round((pagesReadCount / 604) * 100));

  const progressLabel = document.getElementById('khatmProgressText');
  if (progressLabel) {
    progressLabel.textContent = `${pagesReadCount} von 604 Seiten (${percent}%)`;
  }

  const progressBar = document.getElementById('khatmProgressBarFill');
  if (progressBar) {
    progressBar.style.width = `${percent}%`;
  }

  const openMushafBtnText = document.getElementById('khatmOpenMushafBtnText');
  if (openMushafBtnText) {
    openMushafBtnText.textContent = `📖 Heutiges Pensum im Muṣḥaf aufschlagen (Seite ${khatmState.startPageToday}) ➔`;
  }
}
window.updateDedicatedKhatm = updateDedicatedKhatm;

function onDedicatedKhatmDaysInputChanged(val) {
  const d = parseInt(val, 10);
  if (!isNaN(d) && d >= 5 && d <= 365) {
    khatmState.totalDays = d;
    recalcKhatmMath();
    saveKhatmState();
    updateDedicatedKhatm();
  }
}
window.onDedicatedKhatmDaysInputChanged = onDedicatedKhatmDaysInputChanged;

function startKhatmReadingToday() {
  loadKhatmState();
  const targetPage = khatmState.startPageToday || 1;

  localStorage.setItem('quran_current_page', String(targetPage));
  localStorage.setItem('quran_last_position', JSON.stringify({ page: targetPage, surah: 1, ayah: 1 }));

  if (typeof switchMainTab === 'function') {
    switchMainTab('mushaf');
  }
  if (typeof jumpToPage === 'function') {
    jumpToPage(targetPage);
  } else if (typeof loadPage === 'function') {
    loadPage(targetPage);
  }

  if (typeof showToast === 'function') {
    showToast(`📖 Khatm Tag ${khatmState.currentDay}: Seite ${targetPage} geöffnet`);
  }
}
window.startKhatmReadingToday = startKhatmReadingToday;

function markKhatmTodayComplete() {
  loadKhatmState();
  const finishedDay = khatmState.currentDay;
  if (!khatmState.completedDays.includes(finishedDay)) {
    khatmState.completedDays.push(finishedDay);
  }
  if (khatmState.currentDay < khatmState.totalDays) {
    khatmState.currentDay++;
  }
  recalcKhatmMath();
  saveKhatmState();
  updateDedicatedKhatm();

  if (typeof showToast === 'function') {
    showToast(`🎉 Māshā'Allāh! Tag ${finishedDay} abgeschlossen! Weiter zu Tag ${khatmState.currentDay}.`);
  }
}
window.markKhatmTodayComplete = markKhatmTodayComplete;

function resetKhatmPlan() {
  khatmState.currentDay = 1;
  khatmState.completedDays = [];
  recalcKhatmMath();
  saveKhatmState();
  updateDedicatedKhatm();
  if (typeof showToast === 'function') {
    showToast('🔄 Khatm-Plan auf Tag 1 zurückgesetzt');
  }
}
window.resetKhatmPlan = resetKhatmPlan;

function resumeLastReadingPosition() {
  let savedPos = null;
  try {
    savedPos = JSON.parse(localStorage.getItem('quran_last_position') || 'null');
  } catch (e) {}

  const targetPage = savedPos ? (savedPos.page || 1) : parseInt(localStorage.getItem('quran_current_page') || '1', 10);
  
  if (typeof switchMainTab === 'function') {
    switchMainTab('mushaf');
  }
  if (typeof jumpToPage === 'function') {
    jumpToPage(targetPage);
  } else if (typeof loadPage === 'function') {
    loadPage(targetPage);
  }
  if (typeof showToast === 'function') {
    showToast(`📖 Muṣḥaf Seite ${targetPage} geöffnet`);
  }
}
window.resumeLastReadingPosition = resumeLastReadingPosition;

// ============================================================
// 11. DEDICATED PANE 4: COMPREHENSIVE DHIKR, QURANIC DUAS & DALĀ'IL AL-KHAYRĀT
// ============================================================
var currentDhikrCategory = 'all';
var currentDhikrIndex = 0;
var currentDhikrCounter = 0;

function getFilteredDhikrList() {
  if (currentDhikrCategory === 'all') return DHIKR_COLLECTION;
  return DHIKR_COLLECTION.filter(d => d.category === currentDhikrCategory);
}

function setDhikrCategory(cat) {
  currentDhikrCategory = cat;
  currentDhikrIndex = 0;
  currentDhikrCounter = 0;

  const cats = ['all', 'quran', 'dalail', 'sunnah', 'tasbih'];
  cats.forEach(c => {
    const el = document.getElementById('dhikrCat_' + c);
    if (el) {
      const active = (c === cat);
      el.style.background = active ? 'var(--gold-primary)' : 'rgba(255,255,255,0.06)';
      el.style.color = active ? '#000' : '#cbd5e1';
      el.style.borderColor = active ? 'var(--gold-primary)' : 'var(--gold-border)';
      el.style.fontWeight = active ? '800' : '700';
    }
  });

  populateDhikrQuickSelect();
  renderDedicatedDhikr();
}
window.setDhikrCategory = setDhikrCategory;

function populateDhikrQuickSelect() {
  const sel = document.getElementById('dhikrQuickSelect');
  if (!sel) return;
  const list = getFilteredDhikrList();
  const lang = window.currentAppLanguage || 'de';

  let html = '';
  list.forEach((item, idx) => {
    const title = lang === 'ku' ? (item.titleKu || item.titleAr) : 
                 (lang === 'en' ? (item.titleEn || item.titleAr) : (item.titleDe || item.titleAr));
    html += `<option value="${idx}">${idx + 1}. ${title} (${item.sourceAr || ''})</option>`;
  });
  sel.innerHTML = html;
  sel.value = currentDhikrIndex;
}

function onDhikrQuickSelectChange(idx) {
  currentDhikrIndex = parseInt(idx, 10) || 0;
  currentDhikrCounter = 0;
  renderDedicatedDhikr();
}
window.onDhikrQuickSelectChange = onDhikrQuickSelectChange;

function renderDedicatedDhikr() {
  const list = getFilteredDhikrList();
  if (!list || list.length === 0) return;
  
  if (currentDhikrIndex >= list.length) currentDhikrIndex = 0;
  const d = list[currentDhikrIndex];
  if (!d) return;

  const lang = window.currentAppLanguage || 'de';
  const headerEl = document.getElementById('dedicatedDhikrHeaderTitle');
  const catBadgeEl = document.getElementById('dedicatedDhikrCatBadge');
  const arEl = document.getElementById('dedicatedDhikrArText');
  const transEl = document.getElementById('dedicatedDhikrTransText');
  const countEl = document.getElementById('dhikrCounterDisplay');
  const targetEl = document.getElementById('dhikrTargetDisplay');
  const progressLabelEl = document.getElementById('dhikrProgressLabel');
  const sel = document.getElementById('dhikrQuickSelect');

  if (sel && sel.options.length === 0) populateDhikrQuickSelect();
  if (sel && sel.value != currentDhikrIndex) {
    sel.value = currentDhikrIndex;
  }

  if (headerEl) {
    headerEl.textContent = lang === 'ku' ? (d.titleKu || d.titleAr) : 
                          (lang === 'en' ? (d.titleEn || d.titleAr) : (d.titleDe || d.titleAr));
  }
  if (catBadgeEl) {
    catBadgeEl.innerHTML = `<span style="background: rgba(16, 185, 129, 0.2); border: 1px solid #10b981; color: #6ee7b7; padding: 3px 8px; border-radius: 8px; font-size: 0.76rem; font-weight: 700;">${d.categoryLabelAr || ''}</span> <span style="color: var(--gold-light); font-size: 0.78rem;">${d.sourceAr || ''}</span>`;
  }
  if (progressLabelEl) {
    progressLabelEl.textContent = `${currentDhikrIndex + 1} / ${list.length}`;
  }
  if (arEl) {
    arEl.textContent = d.arabic;
  }
  if (transEl) {
    transEl.textContent = lang === 'ku'
      ? (d.ku || d.de)
      : (lang === 'en' ? (d.en || 'English translation not yet available.') : d.de);
  }
  if (countEl) countEl.textContent = currentDhikrCounter;
  if (targetEl) targetEl.textContent = `/ ${d.targetCount || 3}`;
}
window.renderDedicatedDhikr = renderDedicatedDhikr;

function incrementDhikrCounter() {
  const list = getFilteredDhikrList();
  const d = list[currentDhikrIndex];
  currentDhikrCounter++;
  const countEl = document.getElementById('dhikrCounterDisplay');
  if (countEl) countEl.textContent = currentDhikrCounter;

  if (navigator.vibrate) {
    navigator.vibrate(35);
  }

  const target = d ? (d.targetCount || 3) : 3;
  if (currentDhikrCounter === target) {
    if (navigator.vibrate) navigator.vibrate([60, 50, 60]);
    if (typeof showToast === 'function') {
      showToast("🎉 Māshā'Allāh! Ziel für dieses Dhikr erreicht.");
    }
  }
}
window.incrementDhikrCounter = incrementDhikrCounter;

function resetDhikrCounter() {
  currentDhikrCounter = 0;
  const countEl = document.getElementById('dhikrCounterDisplay');
  if (countEl) countEl.textContent = '0';
}
window.resetDhikrCounter = resetDhikrCounter;

function nextDhikrItem() {
  const list = getFilteredDhikrList();
  currentDhikrIndex = (currentDhikrIndex + 1) % list.length;
  currentDhikrCounter = 0;
  renderDedicatedDhikr();
}
window.nextDhikrItem = nextDhikrItem;

function prevDhikrItem() {
  const list = getFilteredDhikrList();
  currentDhikrIndex = (currentDhikrIndex - 1 + list.length) % list.length;
  currentDhikrCounter = 0;
  renderDedicatedDhikr();
}
window.prevDhikrItem = prevDhikrItem;

// 12. DEDICATED PANE 5: BOOKMARKS
// ============================================================
function renderDedicatedBookmarks() {
  const container = document.getElementById('bookmarksDedicatedListContainer');
  if (!container) return;

  let bookmarks = [];
  try {
    bookmarks = JSON.parse(localStorage.getItem('quran_bookmarks') || '[]');
  } catch (e) { bookmarks = []; }

  const searchInput = document.getElementById('bookmarksSearchInput');
  const countEl = document.getElementById('bookmarksSearchCount');
  const q = (searchInput && searchInput.value || '').trim().toLowerCase();

  let filtered = bookmarks;
  if (q) {
    filtered = bookmarks.filter(b => {
      const haystack = [
        b.surahNo, b.ayahNo, b.surahName, b.arabic, b.source, b.label || ''
      ].join(' ').toLowerCase();
      return haystack.indexOf(q) >= 0;
    });
  }

  if (countEl) {
    countEl.textContent = filtered.length + ' of ' + bookmarks.length + ' bookmarks';
  }

  if (filtered.length === 0) {
    container.innerHTML = q
      ? '<div style="text-align: center; padding: 24px; color: #94a3b8;">No bookmarks match your search.</div>'
      : '<div style="text-align: center; padding: 24px; color: #94a3b8;">No bookmarks saved yet.</div>';
    return;
  }

  container.innerHTML = filtered.map((b, idx) => {
    const label = b.label || '—';
    return `
      <div style="background: rgba(18, 14, 11, 0.9); border: 1.5px solid var(--gold-border); border-radius: 12px; padding: 12px 14px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-weight: 700; color: var(--gold-light); font-size: 0.9rem;">Sure ${b.surahNo} : Vers ${b.ayahNo}</span>
            ${label !== '—' ? '<span style="font-size:0.72rem;color:#bbb;background:rgba(255,255,255,.08);padding:2px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.12);">' + escHtml(label) + '</span>' : ''}
          </div>
          <div style="display: flex; gap: 6px;">
            <button onclick="editBookmarkLabel(${idx});" style="background:none;border:none;color:#fcd34d;font-size:0.9rem;cursor:pointer;"><i class="fa-solid fa-pen"></i></button>
            <button onclick="removeBookmark(${idx}); renderDedicatedBookmarks();" style="background:none;border:none;color:#ef4444;font-size:0.9rem;cursor:pointer;"><i class="fa-solid fa-trash-can"></i></button>
          </div>
        </div>
        <div style="font-family: var(--quran-font); font-size: 1.15rem; color: #f8fafc; line-height: 1.6; direction: rtl; text-align: right; margin-bottom: 8px;">${b.arabic}</div>
        <button onclick="jumpToBookmarkedVerse(${b.surahNo}, ${b.ayahNo})" style="width: 100%; padding: 6px; border-radius: 8px; border: 1px solid var(--gold-border); background: rgba(229, 184, 76, 0.15); color: var(--gold-light); font-weight: 700; font-size: 0.8rem; cursor: pointer;">
          Im Muṣḥaf öffnen ➜
        </button>
      </div>
    `;
  }).join('');
}

function escHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function editBookmarkLabel(idx) {
  let bookmarks = [];
  try {
    bookmarks = JSON.parse(localStorage.getItem('quran_bookmarks') || '[]');
  } catch (e) { bookmarks = []; }
  if (!bookmarks[idx]) return;
  const cur = bookmarks[idx].label || '';
  const neu = prompt('ناوی لیبل بگۆرە:', cur);
  if (neu === null) return;
  bookmarks[idx].label = neu;
  localStorage.setItem('quran_bookmarks', JSON.stringify(bookmarks));
  renderDedicatedBookmarks();
  if (typeof showToast === 'function') {
    showToast('ليبل نوێهدۆزرایەوە');
  }
}

function removeBookmark(idx) {
  let bookmarks = [];
  try {
    bookmarks = JSON.parse(localStorage.getItem('quran_bookmarks') || '[]');
    bookmarks.splice(idx, 1);
    localStorage.setItem('quran_bookmarks', JSON.stringify(bookmarks));
  } catch (e) {}
}

function findPageForAyah(surahNum, ayahNum) {
  if (typeof QURAN_ALL_PAGES === 'undefined') return 1;
  const s = parseInt(surahNum, 10);
  const a = parseInt(ayahNum, 10);
  for (let p = 1; p <= 604; p++) {
    const list = QURAN_ALL_PAGES[p];
    if (list && list.some(v => v.surahNum === s && v.num === a)) {
      return p;
    }
  }
  return 1;
}
window.findPageForAyah = findPageForAyah;

function toggleVerseBookmark(surahNo, ayahNo, arabicText, sectionSource) {
  let bookmarks = [];
  try {
    bookmarks = JSON.parse(localStorage.getItem('quran_bookmarks') || '[]');
  } catch (e) { bookmarks = []; }

  const s = parseInt(surahNo, 10);
  const a = parseInt(ayahNo, 10);
  const idx = bookmarks.findIndex(b => b.surahNo === s && b.ayahNo === a);

  const surahs = (typeof ALL_114_SURAHS !== 'undefined' ? ALL_114_SURAHS : (window.ALL_114_SURAHS || []));
  const sMeta = surahs[s - 1] || { name: 'Sure ' + s, arabic: 'سورة ' + s };
  const sName = sMeta.arabic || sMeta.name || ('Sure ' + s);

  if (idx >= 0) {
    bookmarks.splice(idx, 1);
    localStorage.setItem('quran_bookmarks', JSON.stringify(bookmarks));
    if (typeof showToast === 'function') {
      showToast('⭐ Lesezeichen für Sure ' + s + ':' + a + ' entfernt');
    }
  } else {
    const label = prompt('ناوی لیبل بۆ لەسەر لەپێگەیەکە (زۆر بێ بەكار دەێنێ):', '');
    bookmarks.unshift({
      surahNo: s,
      ayahNo: a,
      surahName: sName,
      arabic: arabicText || '',
      source: sectionSource || 'Muṣḥaf',
      label: label || '',
      savedAt: new Date().toISOString()
    });
    localStorage.setItem('quran_bookmarks', JSON.stringify(bookmarks));
    if (typeof showToast === 'function') {
      showToast('⭐ Sure ' + s + ':' + a + ' (' + sName + ') zu Lesezeichen hinzugefügt!');
    }
  }

  if (typeof renderDedicatedBookmarks === 'function') {
    renderDedicatedBookmarks();
  }
}
window.toggleVerseBookmark = toggleVerseBookmark;

function isVerseBookmarked(surahNo, ayahNo) {
  try {
    const bookmarks = JSON.parse(localStorage.getItem('quran_bookmarks') || '[]');
    const s = parseInt(surahNo, 10);
    const a = parseInt(ayahNo, 10);
    return bookmarks.some(b => b.surahNo === s && b.ayahNo === a);
  } catch (e) {
    return false;
  }
}
window.isVerseBookmarked = isVerseBookmarked;

function jumpToBookmarkedVerse(surahNo, ayahNo) {
  const p = findPageForAyah(surahNo, ayahNo);
  if (typeof switchMainTab === 'function') {
    switchMainTab('mushaf');
  }
  if (typeof jumpToPage === 'function') {
    jumpToPage(p);
  } else if (typeof loadPage === 'function') {
    loadPage(p);
  }
  if (typeof showToast === 'function') {
    showToast('📖 Gehe zu Sure ' + surahNo + ':' + ayahNo + ' (Seite ' + p + ')');
  }
}
window.jumpToBookmarkedVerse = jumpToBookmarkedVerse;

// ============================================================
// 13. DEDICATED PANE 6: UNIVERSAL SEARCH
// ============================================================
function renderDedicatedSearch(query) {
  const container = document.getElementById('searchResultsDedicatedContainer');
  if (!container) return;

  const q = (query || '').toLowerCase().trim();
  if (!q) {
    container.innerHTML = '<div style="text-align: center; padding: 24px; color: #94a3b8;">Gib einen Suren-Namen (z.B. Baqarah), Versnummer oder ein Stichwort ein.</div>';
    return;
  }

  const surahs = (typeof ALL_114_SURAHS !== 'undefined' ? ALL_114_SURAHS : (window.ALL_114_SURAHS || []));
  const matches = surahs.filter(s => {
    return s.id.toString() === q ||
           (s.arabic && s.arabic.includes(q)) ||
           (s.name && s.name.toLowerCase().includes(q)) ||
           (s.germanMeaning && s.germanMeaning.toLowerCase().includes(q)) ||
           (s.kurdish && s.kurdish.includes(q));
  });

  if (matches.length === 0) {
    container.innerHTML = `<div style="text-align: center; padding: 24px; color: #94a3b8;">Keine Treffer für "${query}".</div>`;
    return;
  }

  container.innerHTML = matches.map(s => {
    return `
      <div onclick="selectSearchResultSurah(${s.id}, ${s.startPage || 1})" style="background: rgba(18, 14, 11, 0.9); border: 1.5px solid var(--gold-border); border-radius: 12px; padding: 12px 14px; cursor: pointer; display: flex; justify-content: space-between; align-items: center;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--gold-primary); color: #000; font-weight: 800; font-size: 0.84rem; display: flex; align-items: center; justify-content: center;">${s.id}</div>
          <div>
            <div style="font-weight: 700; font-size: 0.95rem; color: #fff;">${s.germanMeaning || s.name || ('Sure ' + s.id)}</div>
            <div style="font-size: 0.78rem; color: #94a3b8;">Seite ${s.startPage || 1} · ${s.versesCount || 0} Verse · ${s.kurdish || s.revelation}</div>
          </div>
        </div>
        <div style="font-family: var(--quran-font); font-size: 1.3rem; color: var(--gold-light);">
          سورة ${s.arabic || s.name}
        </div>
      </div>
    `;
  }).join('');
}

function selectSearchResultSurah(surahId, startPage) {
  if (typeof switchMainTab === 'function') {
    switchMainTab('mushaf');
  }
  if (typeof renderMushafPageDirect === 'function') {
    setTimeout(() => {
      renderMushafPageDirect(startPage, surahId);
    }, 150);
  }
}

// ============================================================
// 14. DEDICATED PANE 7: TAFSIR NAMI PDF & BOOK READER
// ============================================================
let isDedicatedNamiRendering = false;
let dedicatedNamiPdfDoc = null;

function initDedicatedTafsirPdf() {
  populateDedicatedNamiSurahSelect();
  switchDedicatedNamiVol(currentDedicatedNamiVol);
}

function populateDedicatedNamiSurahSelect() {
  const sel = document.getElementById('namiDedicatedSurahSelect');
  if (!sel) return;

  const surahs = (typeof ALL_114_SURAHS !== 'undefined' ? ALL_114_SURAHS : (window.ALL_114_SURAHS || []));
  if (surahs.length === 0) return;
  const lang = window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku';
  const rtl = lang === 'ku' || lang === 'ar';
  sel.innerHTML = surahs.map(s => {
    const ar = s.arabic ? 'سورة ' + s.arabic : (s.name || '');
    const label = rtl ? ar : ((s.name || '') + ' · ' + ar);
    return '<option value="' + s.id + '">' + label + '</option>';
  }).join('');
}

function switchDedicatedNamiVol(volNum) {
  currentDedicatedNamiVol = volNum;
  const cfg = DEDICATED_NAMI_VOLS[volNum] || DEDICATED_NAMI_VOLS[1];
  currentDedicatedNamiPage = 1;

  [1, 2, 3].forEach(v => {
    const btn = document.getElementById(`namiDedicatedVol${v}Btn`);
    if (btn) {
      if (v === volNum) {
        btn.style.background = 'var(--gold-primary)';
        btn.style.color = '#000';
      } else {
        btn.style.background = 'rgba(255,255,255,0.06)';
        btn.style.color = '#cbd5e1';
      }
    }
  });

  const pageInput = document.getElementById('namiDedicatedPageInput');
  if (pageInput) {
    pageInput.max = cfg.maxPage;
    pageInput.value = 1;
  }
  const totalLbl = document.getElementById('namiDedicatedTotalPagesLabel');
  if (totalLbl) totalLbl.textContent = `لە ${cfg.maxPage}`;

  // Select first surah of this volume in dropdown
  const sel = document.getElementById('namiDedicatedSurahSelect');
  if (sel) {
    sel.value = cfg.surahs[0];
  }

  renderDedicatedNamiPdf(1);
}

function stepDedicatedNamiPage(delta) {
  const cfg = DEDICATED_NAMI_VOLS[currentDedicatedNamiVol] || DEDICATED_NAMI_VOLS[1];
  const newPage = Math.max(1, Math.min(cfg.maxPage, currentDedicatedNamiPage + delta));
  if (newPage !== currentDedicatedNamiPage) {
    renderDedicatedNamiPdf(newPage);
  }
}

function onDedicatedNamiSurahChanged(surahId) {
  const sNum = parseInt(surahId, 10);
  let targetVol = 1;
  if (sNum >= 29) targetVol = 3;
  else if (sNum >= 10) targetVol = 2;

  currentDedicatedNamiVol = targetVol;
  [1, 2, 3].forEach(v => {
    const btn = document.getElementById(`namiDedicatedVol${v}Btn`);
    if (btn) {
      if (v === targetVol) {
        btn.style.background = 'var(--gold-primary)';
        btn.style.color = '#000';
      } else {
        btn.style.background = 'rgba(255,255,255,0.06)';
        btn.style.color = '#cbd5e1';
      }
    }
  });

  const cfg = DEDICATED_NAMI_VOLS[targetVol];
  const totalLbl = document.getElementById('namiDedicatedTotalPagesLabel');
  if (totalLbl) totalLbl.textContent = `لە ${cfg.maxPage}`;

  renderDedicatedNamiPdf(currentDedicatedNamiPage);
}

function syncDedicatedNamiSlider() {
  const cfg = DEDICATED_NAMI_VOLS[currentDedicatedNamiVol] || DEDICATED_NAMI_VOLS[1];
  const slider = document.getElementById('namiDedicatedSlider');
  const ends = document.getElementById('namiDedicatedSliderEnds');
  const lang = window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku';
  const rtl = lang === 'ku' || lang === 'ar';
  const num = (n) => (lang === 'de' || lang === 'en') ? String(n) : String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
  if (slider) { slider.max = String(cfg.maxPage); slider.value = String(currentDedicatedNamiPage); }
  if (ends) ends.textContent = '/ ' + num(cfg.maxPage);
}
window.syncDedicatedNamiSlider = syncDedicatedNamiSlider;

async function renderDedicatedNamiPdf(pageNum) {
  currentDedicatedNamiPage = pageNum;
  if (typeof syncDedicatedNamiSlider === 'function') syncDedicatedNamiSlider();
  const pageInput = document.getElementById('namiDedicatedPageInput');
  if (pageInput) pageInput.value = pageNum;

  const canvas = document.getElementById('namiDedicatedCanvas');
  const loading = document.getElementById('namiDedicatedLoading');
  const textBackup = document.getElementById('namiDedicatedTextBackup');

  // Always update authentic Kurdish Tafsir Nami text for the selected surah
  const surahSelect = document.getElementById('namiDedicatedSurahSelect');
  let sId = surahSelect ? parseInt(surahSelect.value, 10) : 1;
  if (isNaN(sId) || sId < 1) sId = 1;

  const surahs = (typeof ALL_114_SURAHS !== 'undefined' ? ALL_114_SURAHS : (window.ALL_114_SURAHS || []));
  const sObj = surahs.find(s => s.id === sId) || { arabic: 'الفاتحة', kurdish: 'فاتیحە' };

  if (textBackup) {
    let kurdishContent = '';
    if (typeof KURDISH_TAFSIR_DATA !== 'undefined' && KURDISH_TAFSIR_DATA[sId]) {
      for (const [aNum, txt] of Object.entries(KURDISH_TAFSIR_DATA[sId])) {
        kurdishContent += `
          <div style="background: rgba(16, 185, 129, 0.08); border-right: 4px solid #10b981; border-radius: 10px; padding: 12px 14px; margin-bottom: 10px;">
            <div style="font-weight: 800; color: #34d399; font-size: 0.95rem; margin-bottom: 4px;">ئایەتی ${aNum} :</div>
            <div style="font-family: var(--kurdish-font); font-size: 1.15rem; line-height: 2; color: #f8fafc;">${txt}</div>
          </div>
        `;
      }
    }
    textBackup.innerHTML = `
      <div style="background: rgba(18, 14, 11, 0.9); border: 1.5px solid var(--gold-border); border-radius: 12px; padding: 14px; margin-top: 10px;">
        <div style="font-size: 1rem; font-weight: 800; color: var(--gold-light); margin-bottom: 10px; border-bottom: 1px solid rgba(229,184,76,0.2); padding-bottom: 6px;">
          📖 تەفسیری نووسراوی سورەتی ${sId}. ${sObj.arabic} - ${sObj.kurdish} (مامۆستا مەلا عەبدولکەریم):
        </div>
        ${kurdishContent || '<div style="color: #94a3b8; text-align: center;">دەقی تەفسیر ئامادە دەکرێت...</div>'}
      </div>
    `;
  }

  // Attempt PDF.js rendering to canvas
  if (canvas && typeof pdfjsLib !== 'undefined') {
    if (loading) loading.style.display = 'flex';
    try {
      const cfg = DEDICATED_NAMI_VOLS[currentDedicatedNamiVol];
      let docData = null;
      try {
        const pdfResp = await fetch(cfg.file);
        if (pdfResp.ok) {
          const buf = await pdfResp.arrayBuffer();
          docData = new Uint8Array(buf);
        }
      } catch (fErr) {}
      const loadingTask = pdfjsLib.getDocument(docData ? {
        data: docData,
        disableWorker: true
      } : {
        url: cfg.file,
        disableWorker: true
      });
      const doc = await loadingTask.promise;
      const safePage = Math.max(1, Math.min(pageNum, doc.numPages));
      const page = await doc.getPage(safePage);
      
      const viewport = page.getViewport({ scale: 1.2 });
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: viewport }).promise;
      canvas.style.display = 'block';
    } catch (e) {
      console.log('PDF canvas render fallback to text mode:', e);
      if (canvas) canvas.style.display = 'none';
    } finally {
      if (loading) loading.style.display = 'none';
    }
  }
}

// ============================================================
// 15. GLOBAL EXPORTS
// ============================================================
window.initQuranUltimate = initQuranUltimate;
window.renderDailyVerseCard = renderDailyVerseCard;
window.nextDailyVerse = nextDailyVerse;
window.playDailyVerseAudio = playDailyVerseAudio;
window.bookmarkDailyVerse = bookmarkDailyVerse;
window.copyDailyVerse = copyDailyVerse;
window.resumeLastReadingPosition = resumeLastReadingPosition;

window.renderDedicatedTajweed = renderDedicatedTajweed;
window.renderDedicatedDictionary = renderDedicatedDictionary;
window.updateDedicatedKhatm = updateDedicatedKhatm;
window.renderDedicatedDhikr = renderDedicatedDhikr;
window.incrementDhikrCounter = incrementDhikrCounter;
window.resetDhikrCounter = resetDhikrCounter;
window.nextDhikrItem = nextDhikrItem;
window.prevDhikrItem = prevDhikrItem;
window.renderDedicatedBookmarks = renderDedicatedBookmarks;
window.editBookmarkLabel = editBookmarkLabel;
window.removeBookmark = removeBookmark;
window.jumpToBookmarkedVerse = jumpToBookmarkedVerse;
window.renderDedicatedSearch = renderDedicatedSearch;
window.selectSearchResultSurah = selectSearchResultSurah;

window.initDedicatedTafsirPdf = initDedicatedTafsirPdf;
window.switchDedicatedNamiVol = switchDedicatedNamiVol;
window.stepDedicatedNamiPage = stepDedicatedNamiPage;
window.onDedicatedNamiSurahChanged = onDedicatedNamiSurahChanged;
window.renderDedicatedNamiPdf = renderDedicatedNamiPdf;

// ============================================================
// ============================================================
// ============================================================
// ============================================================
// 16. TARTEEL AI SMART RECITATION & HIFZ REVEALING ENGINE (MASTERCLASS V4 - PROGRESSIVE LIVE REVEAL)
// ============================================================
const TARTEEL_I18N = {
  fa: {
    singleModeBadge: 'تک‌آیه',
    contModeBadge: 'پیوسته (خودکار)',
    singleModeDesc: (a) => `🎯 هدف: آیه ${a} · آیه را بخوانید (با پایان آیه، خودکار به آیه بعدی می‌رود)`,
    contModeDesc: (a) => `🎯 هدف: آیه ${a} · پیوسته قرائت کنید، آیه‌ها به طور خودکار پیش می‌روند`,
    listening: '🎙️ در حال گوش دادن به قرائت... (به عربی تلاوت بفرمایید)',
    listeningShort: 'در حال شنیدن...',
    wordProgressBadge: (cur, tot) => `${cur}/${tot} کلمه`,
    matchSuccess: (a) => `✓ آیه ${a} با موفقیت تشخیص داده شد!`,
    matchMistake: (a, pct) => `⚠️ آیه ${a} دقیق نبود (${pct}٪) · لطفاً تکرار فرمایید`,
    pageComplete: (p) => `🎉 صفحه ${p} کامل شد! صفحه بعد...`,
    shortPause: 'مکث کوتاه تجویدی...',
    nextAyahAutoPrompt: (a) => `🎯 ادامه با آیه ${a}...`,
    noSpeechError: 'صدایی شنیده نشد',
    micDeniedError: 'دسترسی به میکروفون داده نشده است',
    offlineNotice: 'ℹ️ حالت آفلاین: استفاده از تشخیص صدای داخلی دستگاه',
    networkNotice: '⚠️ ارتباط با سرور تشخیص صدای گوگل نیازمند اینترنت است',
    rewindToast: '« صفحه از ابتدا شروع شد',
    readingModeToast: '📖 حالت مطالعه کامل مصحف',
    hifzModeToast: '📝 حالت آزمون حفظ (کشف کلمه به کلمه)',
    singleActiveToast: '✓ حالت تک‌آیه فعال شد',
    contActiveToast: '✓ حالت پیوسته (خودکار) فعال شد',
    noMistakes: 'هیچ خطایی ثبت نشد؛ بسیار عالی!',
    recitedLabel: 'خوانده‌شده'
  },
  ku: {
    singleModeBadge: 'تک ئایەت',
    contModeBadge: 'بەردەوام (خۆکار)',
    singleModeDesc: (a) => `🎯 ئامانج: ئایەتی ${a} · ئایەتەکە بخوێنەوە (خۆکار دەچێتە ئایەتی دواتر)`,
    contModeDesc: (a) => `🎯 ئامانج: ئایەتی ${a} · بەردەوام بخوێنەوە، ئایەتەکان خۆکار دەڕۆنە پێش`,
    listening: '🎙️ گوێگرتن لە خوێندنەوە... (بە عەرەبی بخوێنەوە)',
    listeningShort: 'گوێگرتن...',
    wordProgressBadge: (cur, tot) => `${cur}/${tot} وشە`,
    matchSuccess: (a) => `✓ ئایەتی ${a} بە تەواوی ناسرایەوە!`,
    matchMistake: (a, pct) => `⚠️ ئایەتی ${a} ورد نەبوو (${pct}%) · تکایە دووبارەی بکەرەوە`,
    pageComplete: (p) => `🎉 پەڕەی ${p} تەواو بوو! پەڕەی دواتر...`,
    shortPause: 'پشوودانێکی کورت...',
    nextAyahAutoPrompt: (a) => `🎯 بەردەوام بە لەگەڵ ئایەتی ${a}...`,
    noSpeechError: 'هیچ دەنگێک نەبیسترا',
    micDeniedError: 'ڕێگەپێدانی مایکرۆفۆن نەدراوە',
    offlineNotice: 'ℹ️ دۆخی ئۆفلاین: ناسینەوەی ناوخۆیی ئامێرەکە بەکاردێت',
    networkNotice: '⚠️ پێویستی بە ئینتەرنێت هەیە بۆ ناسینەوەی دەنگی گووگڵ',
    rewindToast: '« پەڕە لە سەرەتاوە دەستی پێکردەوە',
    readingModeToast: '📖 دۆخی خوێندنەوەی تەواوی مصحف',
    hifzModeToast: '📝 دۆخی تاقیکردنەوەی لەبەرکردن چالاکە',
    singleActiveToast: '✓ دۆخی تاک ئایەت چالاک کرا',
    contActiveToast: '✓ دۆخی بەردەوام چالاک کرا',
    noMistakes: 'هیچ هەڵەیەک تۆمار نەکراوە. زۆر باشە!',
    recitedLabel: 'خوێندراوە'
  },
  ar: {
    singleModeBadge: 'آية واحدة',
    contModeBadge: 'مستمر (تلقائي)',
    singleModeDesc: (a) => `🎯 الهدف: آية ${a} · اتلُ الآية الكريمة`,
    contModeDesc: (a) => `🎯 الهدف: آية ${a} · اتلُ باستمرار، وتتقدم الآيات تلقائياً`,
    listening: '🎙️ جاري الاستماع للتلاوة العطرة...',
    listeningShort: 'استماع...',
    wordProgressBadge: (cur, tot) => `${cur}/${tot} كلمات`,
    matchSuccess: (a) => `✓ تم التعرف على الآية ${a} بنجاح!`,
    matchMistake: (a, pct) => `⚠️ الآية ${a} تحتاج لمزيد من الدقة (${pct}%)`,
    pageComplete: (p) => `🎉 تم إتمام الصفحة ${p}!`,
    shortPause: 'وقفة تنفس قصيرة...',
    nextAyahAutoPrompt: (a) => `🎯 الآية التالية ${a}...`,
    noSpeechError: 'لم يتم التقاط صوت',
    micDeniedError: 'تم رفض إذن المیکروفون',
    offlineNotice: 'ℹ️ وضع عدم الاتصال: استخدام المحرك المحلي للجهاز',
    networkNotice: '⚠️ يتطلب الاتصال بالإنترنت للتعرف الصوتي من جوجل',
    rewindToast: '« تمت إعادة الصفحة من البداية',
    readingModeToast: '📖 وضع قراءة المصحف كاملاً',
    hifzModeToast: '📝 وضع اختبار الحفظ التراكمي',
    singleActiveToast: '✓ تم تفعيل وضع الآية الواحدة',
    contActiveToast: '✓ تم تفعيل وضع التلاوة المستمرة',
    noMistakes: 'أحسنت! لا توجد أخطاء',
    recitedLabel: 'تمت قراءته'
  },
  de: {
    singleModeBadge: 'Einzelvers',
    contModeBadge: 'Fortlaufend',
    singleModeDesc: (a) => `🎯 Ziel: Vers ${a} · Rezitiere den Vers (rückt automatisch vor)`,
    contModeDesc: (a) => `🎯 Ziel: Vers ${a} · Fortlaufend rezitieren, Verse rücken automatisch vor`,
    listening: '🎙️ Höre Rezitation... (Sprich arabisch)',
    listeningShort: 'Höre...',
    wordProgressBadge: (cur, tot) => `${cur}/${tot} Wörter`,
    matchSuccess: (a) => `✓ Vers ${a} vollständig erkannt!`,
    matchMistake: (a, pct) => `⚠️ Vers ${a} nicht genau genug (${pct}%) · Bitte wiederholen`,
    pageComplete: (p) => `🎉 Seite ${p} abgeschlossen! Nächste Seite...`,
    shortPause: 'Kurze Atempause...',
    nextAyahAutoPrompt: (a) => `🎯 Weiter mit Vers ${a}...`,
    noSpeechError: 'Keine Stimme erkannt',
    micDeniedError: 'Mikrofonzugriff verweigert',
    offlineNotice: 'ℹ️ Offline-Modus aktiv: Nutzt geräteinterne Spracherkennung',
    networkNotice: '⚠️ Internetverbindung für Google-Spracherkennung erforderlich',
    rewindToast: '« Seite neu gestartet',
    readingModeToast: '📖 Volltext-Muṣḥaf Lesemodus',
    hifzModeToast: '📝 Hifz-Prüfmodus aktiv (Wort-für-Wort Aufdeckung)',
    singleActiveToast: '✓ Einzelvers-Modus aktiv',
    contActiveToast: '✓ Fortlaufend-Modus aktiv',
    noMistakes: 'Keine Fehler erkannt. Hervorragend!',
    recitedLabel: 'Erkannt'
  }
};

function getTarteelText(key, ...args) {
  let lang = 'fa';
  try {
    lang = localStorage.getItem('quran_app_language') || (typeof currentAppLanguage !== 'undefined' ? currentAppLanguage : null) || (typeof state !== 'undefined' ? state.lang : null) || 'fa';
  } catch(e) {
    lang = 'fa';
  }
  const table = TARTEEL_I18N[lang] || TARTEEL_I18N['fa'] || TARTEEL_I18N['ku'] || TARTEEL_I18N['de'];
  const val = table ? table[key] : null;
  if (typeof val === 'function') return val(...args);
  return val || key;
}
window.getTarteelText = getTarteelText;

var tarteelState = window.tarteelState = {
  page: 1,
  surah: 1,
  targetAyah: 1,
  reciteMode: localStorage.getItem('tarteel_recite_mode') || 'continuous',  // 'continuous' (خوکار / اتوماتیک) vs 'single'
  hideMode: true,        // Hifz Blank Mode by default
  revealed: {},          // key: "surah:ayah" -> true (fully revealed)
  revealedWords: {},     // key: "surah:ayah" -> number of words sequentially revealed (Progressive Reveal)
  isRecording: false,
  timerSeconds: 0,
  timerInterval: null,
  speechRecognizer: null,
  audioContext: null,
  analyser: null,
  audioStream: null,
  audioAnimFrame: null,
  sheikhAudio: null,
  isSheikhPlaying: false,
  mistakesCount: 0,
  mistakesLog: [],
  ignoreSpeechBeforeTime: 0,
  isPacingPause: false,
  settings: {
    soundOnMistake: true,
    autoSheikhCorrection: false,
    strictness: 0.75
  }
};
window.tarteelState = tarteelState;

// Web Audio API Synthesized Chimes (Zero external dependencies)
function playTarteelTone(type) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (type === 'wordSuccess') {
      // Soft gentle micro-chime for progressive word reveal
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (type === 'success') {
      // Harmonic uplifting chime for completed ayah (C5 -> E5 -> G5)
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0, now + idx * 0.09);
        gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.39);
      });
    } else if (type === 'pageComplete') {
      // Celebratory completion fanfare
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0, now + idx * 0.1);
        gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.46);
      });
    } else if (type === 'mistake') {
      [311.13, 261.63].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0, now + idx * 0.12);
        gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.31);
      });
    }
  } catch (e) {
    console.log('Audio chime notice:', e);
  }
}
window.playTarteelTone = playTarteelTone;

// Precision Arabic Quran string normalizer with Dagger-Alef conversion, 1000/١٠٠٠ translation & Muqatta'at
function normalizeArabicForMatch(text) {
  if (!text) return '';
  return String(text)
    // 1000 / ١٠٠٠ -> الف (Arabic thousands spoken as Alif)
    .replace(/(?:1000|١٠٠٠)/g, ' الف ')
    .replace(/\u0670/g, 'ا')                              // Convert Dagger Alef (\u0670) to standard Alef 'ا'
    .replace(/[\u064B-\u065F\u06D6-\u06ED]/g, '')        // Remove tashkeel & Quranic pause marks
    .replace(/[إأآءئؤٱ]/g, 'ا')                             // Normalize all forms of hamza / alef
    .replace(/ة/g, 'ه')                                     // Normalize taa marbuta
    .replace(/[\u064A\u06CC\u0649]/g, 'ي')                 // Normalize alef maqsura and Persian/Kurdish yeh
    .replace(/[\u0643\u06A9\u06AA]/g, 'ك')                 // Normalize Persian/Kurdish kaf to Arabic kaf
    .replace(/ـ/g, '')                                      // Remove tatweel
    // Muqatta'at spoken variants to standardized forms (e.g. Alif Lam Mim -> الم)
    .replace(/[اإأ]لف\s*ل[اآ]م\s*م[يی]م/g, 'الم')
    .replace(/[اإأ]لف\s*ل[اآ]\s*م[يی]م/g, 'الم')
    .replace(/[اإأ]لفل[اآ]م\s*م[يی]م/g, 'الم')
    .replace(/[اإأ]لفل[اآ]ميم/g, 'الم')
    .replace(/[اإأ]لف\s*ل[اآ]ميم/g, 'الم')
    .replace(/[اإأ]لف\s*ل[اآ]م/g, 'الم')
    .replace(/[٠-٩0-9]/g, '')                               // Remove remaining numerals AFTER 1000 converted
    // Normalize repeated Madd letters (Tajweed elongations: الرحمااان -> الرحمان)
    .replace(/ا+/g, 'ا')
    .replace(/و+/g, 'و')
    .replace(/ي+/g, 'ي')
    // Normalize fused words common in Arabic STT
    .replace(/الحمدلله/g, 'الحمد لله')
    .replace(/بسمالله/g, 'بسم الله')
    .replace(/سبحانالله/g, 'سبحان الله')
    .replace(/استغفرالله/g, 'استغفر الله')
    .replace(/انشاءالله/g, 'ان شاء الله')
    .replace(/[^\u0621-\u064A\s]/g, '')                   // Keep only Arabic letters and spaces
    .replace(/\s+/g, ' ')
    .trim();
}
window.normalizeArabicForMatch = normalizeArabicForMatch;

function toQuranPhoneticConsonants(w) {
  if (!w) return '';
  return String(w)
    .replace(/[صث]/g, 'س')
    .replace(/[ذضظ]/g, 'ز')
    .replace(/ط/g, 'ت')
    .replace(/ح/g, 'ه')
    .replace(/ع/g, 'ا')
    .replace(/[قغ]/g, 'ك')
    .replace(/[اوي]/g, '');
}

function stripArabicPrefix(w) {
  if (!w) return '';
  if (w.startsWith('ال') && w.length > 4) return w.substring(2);
  if ((w.startsWith('و') || w.startsWith('ف') || w.startsWith('ب') || w.startsWith('ل') || w.startsWith('ك')) && w.length > 3) {
    const sub = w.substring(1);
    if (sub.startsWith('ال') && sub.length > 4) return sub.substring(2);
    return sub;
  }
  return w;
}

function calculateLevenshteinSimilarity(s1, s2) {
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  const len1 = s1.length;
  const len2 = s2.length;
  const matrix = Array.from({ length: len1 + 1 }, () => new Array(len2 + 1).fill(0));

  for (let i = 0; i <= len1; i++) matrix[i][0] = i;
  for (let j = 0; j <= len2; j++) matrix[0][j] = j;

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  const dist = matrix[len1][len2];
  return 1 - (dist / Math.max(len1, len2));
}

function stripArabicPrefixStrict(w) {
  if (!w) return '';
  if (w.startsWith('ال') && w.length >= 4) return w.substring(2);
  if ((w.startsWith('و') || w.startsWith('ف') || w.startsWith('ب') || w.startsWith('ل')) && w.length >= 4) {
    const sub = w.substring(1);
    if (sub.startsWith('ال') && sub.length >= 4) return sub.substring(2);
    return sub;
  }
  return w;
}

function doArabicWordsMatch(w1, w2) {
  const n1 = normalizeArabicForMatch(w1);
  const n2 = normalizeArabicForMatch(w2);
  if (!n1 || !n2) return false;
  if (n1 === n2) return true;

  // Muqatta'at: Alif Lam Mim equivalence
  if ((n1 === 'الم' || n1 === 'الف' || n1 === 'الفلام' || n1 === 'الف لام ميم' || n1 === '1000' || n1 === '١٠٠٠') &&
      (n2 === 'الم' || n2 === 'الف' || n2 === 'الفلام' || n2 === 'الف لام ميم')) return true;

  // Specific Quran orthography aliases
  if ((n1 === 'مالك' && n2 === 'ملك') || (n1 === 'ملك' && n2 === 'مالك')) return true;
  if ((n1 === 'الصراط' && n2 === 'السراط') || (n1 === 'السراط' && n2 === 'الصراط')) return true;
  if ((n1 === 'الرحمن' && n2 === 'الرحمان') || (n1 === 'الرحمان' && n2 === 'الرحمن')) return true;
  if ((n1 === 'ذلك' && (n2 === 'ذالك' || n2 === 'زالك')) ||
      (n2 === 'ذلك' && (n1 === 'ذالك' || n1 === 'زالك'))) return true;
  if ((n1 === 'طه' && n2 === 'طاها') || (n1 === 'طاها' && n2 === 'طه')) return true;
  if ((n1 === 'يس' && n2 === 'ياسين') || (n1 === 'ياسين' && n2 === 'يس')) return true;

  // Prefix match (e.g. بالحق vs الحق, والسماء vs السماء) for words >= 3 letters
  const p1 = stripArabicPrefixStrict(n1);
  const p2 = stripArabicPrefixStrict(n2);
  if (p1.length >= 3 && p2.length >= 3 && p1 === p2) return true;

  // High threshold similarity (only for long words >= 5 letters, 1 acoustic typo max)
  // Short words (< 5 letters) MUST be exact to prevent false positive triggers!
  if (n1.length >= 5 && n2.length >= 5) {
    if (calculateLevenshteinSimilarity(n1, n2) >= 0.82) return true;
    if (p1.length >= 4 && p2.length >= 4 && calculateLevenshteinSimilarity(p1, p2) >= 0.82) return true;
  }

  return false;
}
window.doArabicWordsMatch = doArabicWordsMatch;

// Strict Word-by-Word Streaming Evaluator (No False Positives - Never Auto-Completes on Mistakes)
function evaluateAyahWordStream(fullSessionSpoken, latestChunk, rawTargetWords, currentRevealed) {
  const normSFull = normalizeArabicForMatch(fullSessionSpoken).split(' ').filter(w => w.length > 0);
  const normSLatest = normalizeArabicForMatch(latestChunk).split(' ').filter(w => w.length > 0);
  const normTarget = rawTargetWords.map(w => normalizeArabicForMatch(w)).filter(w => w.length > 0);
  const T = normTarget.length;

  if (T === 0) return { matchedWords: 0, totalWords: 0, isComplete: false };

  // Special pass for Ayah 1 (الم or single-word Muqatta'at)
  if (T === 1 && (normTarget[0] === 'الم' || rawTargetWords[0] === 'الم')) {
    const fullSpokenNorm = normalizeArabicForMatch(fullSessionSpoken);
    const latestNorm = normalizeArabicForMatch(latestChunk);
    
    // Check if user specifically recited Alif-Lam-Mim (or Arabic 1000/Alf/AlifLam)
    const isAlifLamMimSpoken = fullSpokenNorm.includes('الم') || fullSpokenNorm.includes('الف') || 
                               latestNorm.includes('الم') || latestNorm.includes('الف');
                               
    if (isAlifLamMimSpoken) {
      return { matchedWords: 1, totalWords: 1, isComplete: true };
    }
    
    if (fullSpokenNorm.includes('بسم الله') || latestNorm.includes('بسم الله')) {
      const liveEl = document.getElementById('tarteelSpeechLiveText');
      if (liveEl) liveEl.textContent = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ 🌸 (خوێندنەوەی دەستپێک - ئێستا بڵێ: الم)';
      return { matchedWords: 0, totalWords: 1, isComplete: false };
    }
    return { matchedWords: 0, totalWords: 1, isComplete: false };
  }

  // Strict Sequential Progression: Never skip unrecited words!
  let maxMatched = currentRevealed;
  const candidateTokenStreams = [normSFull, normSLatest];

  for (const sTokens of candidateTokenStreams) {
    if (!sTokens || sTokens.length === 0) continue;
    let tIdx = 0;

    for (let sIdx = 0; sIdx < sTokens.length && tIdx < T; sIdx++) {
      const sw = sTokens[sIdx];
      const tw = normTarget[tIdx];

      // 1. Direct word match
      if (doArabicWordsMatch(sw, tw)) {
        tIdx++;
        continue;
      }

      // 2. Compound word check: two target words spoken as one (e.g. ان لا -> الا)
      if (tIdx + 1 < T && doArabicWordsMatch(sw, tw + normTarget[tIdx + 1])) {
        tIdx += 2;
        continue;
      }

      // 3. Two spoken tokens form one target word (e.g. ها ذا -> هذا)
      if (sIdx + 1 < sTokens.length && doArabicWordsMatch(sw + sTokens[sIdx + 1], tw)) {
        tIdx++;
        sIdx++;
        continue;
      }

      // Word mismatch: DO NOT SKIP. User must recite the expected word!
    }

    if (tIdx > maxMatched) {
      maxMatched = tIdx;
    }
  }

  const finalMatched = Math.min(T, Math.max(currentRevealed, maxMatched));
  // Strictly requires 100% of words in the ayah to match before completing!
  const isComplete = (finalMatched === T);

  return {
    matchedWords: finalMatched,
    totalWords: T,
    isComplete: isComplete
  };
}
window.evaluateAyahWordStream = evaluateAyahWordStream;
window.evaluateProgressiveWords = function(spokenText, targetAyahText) {
  const rawTargetWords = (targetAyahText || '').split(/\s+/).filter(w => w.length > 0);
  return evaluateAyahWordStream(spokenText, spokenText, rawTargetWords, 0);
};

// Mode Toggle Handler: 1. Einzelvers vs 2. Fortlaufend
function setTarteelReciteMode(mode) {
  tarteelState.reciteMode = mode;
  try { localStorage.setItem('tarteel_recite_mode', mode); } catch (e) {}

  const pane = document.getElementById('paneMicTest');
  const mushafBox = document.getElementById('tarteelMushafCanvas');
  const singleBox = document.getElementById('tarteelSingleVerseStage');
  const singleBtn = document.getElementById('tarteelModeSingleBtn');
  const contBtn = document.getElementById('tarteelModeContBtn');
  const badge = document.getElementById('tarteelModeBadgeIndicator');
  const isSingle = (mode === 'single');

  if (pane) pane.classList.toggle('mode-single-verse', isSingle);
  if (mushafBox) mushafBox.style.display = isSingle ? 'none' : '';
  if (singleBox) singleBox.style.display = isSingle ? 'flex' : 'none';

  if (isSingle) {
    if (singleBtn) {
      singleBtn.classList.add('active-mode');
      singleBtn.style.background = '';
      singleBtn.style.color = '';
      singleBtn.style.boxShadow = '';
    }
    if (contBtn) {
      contBtn.classList.remove('active-mode');
      contBtn.style.background = '';
      contBtn.style.color = '';
      contBtn.style.boxShadow = '';
    }
    if (badge) {
      badge.textContent = getTarteelText('singleModeBadge');
    }
    renderTarteelMushafPage();
    updateTarteelStatusText(getTarteelText('singleModeDesc', tarteelState.targetAyah));
  } else {
    if (contBtn) {
      contBtn.classList.add('active-mode');
      contBtn.style.background = '';
      contBtn.style.color = '';
      contBtn.style.boxShadow = '';
    }
    if (singleBtn) {
      singleBtn.classList.remove('active-mode');
      singleBtn.style.background = '';
      singleBtn.style.color = '';
      singleBtn.style.boxShadow = '';
    }
    if (badge) {
      badge.textContent = getTarteelText('contModeBadge');
    }
    renderTarteelMushafPage();
    updateTarteelStatusText(getTarteelText('contModeDesc', tarteelState.targetAyah));
  }
}
window.setTarteelReciteMode = setTarteelReciteMode;

function getTarteelMicHeadline(isListening) {
  let lang = 'de';
  try {
    lang = localStorage.getItem('quran_app_language') || (typeof currentAppLanguage !== 'undefined' ? currentAppLanguage : null) || 'de';
  } catch (e) {}
  if (lang === 'ku') return isListening ? 'گوێگرتن (مایکرۆفۆن)' : 'ئامادەیە (مایکرۆفۆن)';
  if (lang === 'ar') return isListening ? 'جاري الاستماع (ميكروفون)' : 'جاهز (ميكروفون)';
  if (lang === 'fa') return isListening ? 'در حال شنیدن (میکروفون)' : 'آماده (میکروفون)';
  if (lang === 'en') return isListening ? 'Listening (Mic)' : 'Ready (Microphone)';
  return isListening ? 'Höre (Mikrofon)' : 'Bereit (Mikrofon)';
}

function updateTarteelStatusText(text, isSuccess, isError) {
  const statusEl = document.getElementById('tarteelTargetStatusText');
  const bannerEl = document.getElementById('tarteelVerificationBanner');
  const headlineEl = document.getElementById('tarteelStatusHeadline');

  if (headlineEl) {
    headlineEl.textContent = getTarteelMicHeadline(!!tarteelState.isRecording);
  }
  if (statusEl && typeof text === 'string') {
    let cleanText = text.replace(/^🎯\s*/, '');
    if (!isSuccess && !isError && cleanText.indexOf(' · ') !== -1) {
      cleanText = cleanText.split(' · ')[0];
    }
    statusEl.textContent = cleanText;
    statusEl.title = text;
  }
  if (bannerEl) {
    bannerEl.style.background = '';
    bannerEl.style.borderColor = '';
    bannerEl.style.color = '';
    bannerEl.classList.toggle('is-success', !!isSuccess);
    bannerEl.classList.toggle('is-error', !!isError);
  }
}

// Step Target Verse (+1 or -1)
function stepTarteelTargetVerse(delta) {
  const verses = getTarteelVersesForPage(tarteelState.page);
  if (!verses || verses.length === 0) return;

  const curIdx = verses.findIndex(v => v.num === tarteelState.targetAyah && v.surahNum === tarteelState.surah);
  const newIdx = curIdx + delta;

  if (newIdx >= 0 && newIdx < verses.length) {
    tarteelState.targetAyah = verses[newIdx].num;
    tarteelState.surah = verses[newIdx].surahNum;
    if (delta < 0 && tarteelState.hideMode) {
      const prevKey = `${verses[curIdx].surahNum}:${verses[curIdx].num}`;
      delete tarteelState.revealed[prevKey];
      delete tarteelState.revealedWords[prevKey];
      const newKey = `${verses[newIdx].surahNum}:${verses[newIdx].num}`;
      delete tarteelState.revealed[newKey];
      delete tarteelState.revealedWords[newKey];
    }
    tarteelAlignedKey = '';
    if (typeof syncTarteelAlignerToTarget === 'function') syncTarteelAlignerToTarget(false);
    renderTarteelMushafPage();
    updateTarteelStatusText(getTarteelText(tarteelState.reciteMode === 'single' ? 'singleModeDesc' : 'contModeDesc', tarteelState.targetAyah));
  } else if (delta > 0 && tarteelState.page < 604) {
    changeTarteelPage(tarteelState.page + 1);
  } else if (delta < 0 && tarteelState.page > 1) {
    changeTarteelPage(tarteelState.page - 1);
  }
}
window.stepTarteelTargetVerse = stepTarteelTargetVerse;
window.stepTarteelAyah = stepTarteelTargetVerse;

// Rewind Page (reset all revealed back to blank)
function rewindTarteelPage() {
  tarteelState.hideMode = true;
  tarteelState.revealed = {};
  tarteelState.revealedWords = {};
  const verses = getTarteelVersesForPage(tarteelState.page);
  if (verses && verses.length > 0) {
    tarteelState.surah = verses[0].surahNum;
    tarteelState.targetAyah = verses[0].num;
  }
  tarteelAlignedKey = '';
  if (typeof syncTarteelAlignerToTarget === 'function') syncTarteelAlignerToTarget(true);
  renderTarteelMushafPage();
  updateTarteelStatusText(getTarteelText(tarteelState.reciteMode === 'single' ? 'singleModeDesc' : 'contModeDesc', tarteelState.targetAyah));
  if (typeof showToast === 'function') showToast(getTarteelText('rewindToast'));
}
window.rewindTarteelPage = rewindTarteelPage;

// Mode 1 (Book Icon): Reveal ALL verses on page (or show slate preview words in Single-Verse mode)
function showAllTarteelVerses() {
  if (tarteelState.reciteMode === 'single') {
    tarteelState.svStrictVeil = false;
    try { localStorage.setItem('tarteel_sv_veil', '0'); } catch (e) {}
    renderTarteelMushafPage();
    if (typeof showToast === 'function') showToast(getTarteelText('readingModeToast'));
    return;
  }
  tarteelState.hideMode = false;
  const verses = getTarteelVersesForPage(tarteelState.page);
  verses.forEach(v => {
    tarteelState.revealed[`${v.surahNum}:${v.num}`] = true;
  });
  renderTarteelMushafPage();
  if (typeof showToast === 'function') showToast(getTarteelText('readingModeToast'));
}
window.showAllTarteelVerses = showAllTarteelVerses;
window.toggleTarteelReadingMode = showAllTarteelVerses;

// Mode 2 (Eye Icon): Hifz Hide Mode (or toggle strict Hifz frosted-glass veil in Single-Verse mode)
function showOnlyTargetTarteelAyah() {
  if (tarteelState.reciteMode === 'single') {
    tarteelState.svStrictVeil = !tarteelState.svStrictVeil;
    try { localStorage.setItem('tarteel_sv_veil', tarteelState.svStrictVeil ? '1' : '0'); } catch (e) {}
    renderTarteelMushafPage();
    if (typeof showToast === 'function') showToast(getTarteelText(tarteelState.svStrictVeil ? 'hifzModeToast' : 'readingModeToast'));
    return;
  }
  tarteelState.hideMode = true;
  tarteelState.revealed = {};
  tarteelState.revealedWords = {};
  const targetKey = `${tarteelState.surah}:${tarteelState.targetAyah}`;
  tarteelState.revealed[targetKey] = true;
  tarteelAlignedKey = '';
  renderTarteelMushafPage();
}
window.showOnlyTargetTarteelAyah = showOnlyTargetTarteelAyah;
window.toggleTarteelHideMode = showOnlyTargetTarteelAyah;

// Change Tarteel Page
function changeTarteelPage(pNum) {
  const p = Math.max(1, Math.min(604, parseInt(pNum) || 1));
  tarteelState.page = p;
  const pInput = document.getElementById('tarteelPageInput');
  if (pInput) pInput.value = p;

  const verses = getTarteelVersesForPage(p);
  if (verses && verses.length > 0) {
    tarteelState.surah = verses[0].surahNum;
    tarteelState.targetAyah = verses[0].num;
  }
  tarteelState.revealed = {};
  tarteelState.revealedWords = {};
  tarteelAlignedKey = '';
  if (typeof syncTarteelAlignerToTarget === 'function') syncTarteelAlignerToTarget(true);
  renderTarteelMushafPage();
  updateTarteelStatusText(getTarteelText(tarteelState.reciteMode === 'single' ? 'singleModeDesc' : 'contModeDesc', tarteelState.targetAyah));
}
window.changeTarteelPage = changeTarteelPage;

// Sheikh Help Audio Playback (with Offline Cache + Live Green Ring Progress)
function playTarteelSheikhHelp() {
  if (tarteelState.isSheikhPlaying && tarteelState.sheikhAudio) {
    tarteelState.sheikhAudio.pause();
    tarteelState.isSheikhPlaying = false;
    const icon = document.getElementById('tarteelSheikhHelpIcon');
    if (icon) icon.className = 'fa-solid fa-headphones';
    if (!tarteelState.isRecording && window.SmartVoiceFX) {
      try { window.SmartVoiceFX.stop(); } catch (e) {}
    }
    return;
  }

  const s = tarteelState.surah || 1;
  const a = tarteelState.targetAyah || 1;
  const qari = (document.getElementById('tarteelQariSelect') && document.getElementById('tarteelQariSelect').value)
    || (window.state && window.state.qari)
    || localStorage.getItem('quran_qari')
    || 'Alafasy_128kbps';
  const sPad = String(s).padStart(3, '0');
  const aPad = String(a).padStart(3, '0');
  const netUrl = `https://everyayah.com/data/${qari}/${sPad}${aPad}.mp3`;

  if (!tarteelState.sheikhAudio) {
    tarteelState.sheikhAudio = new Audio();
  }
  const aud = tarteelState.sheikhAudio;

  aud.ontimeupdate = () => {
    if (aud.duration && isFinite(aud.duration) && window.SmartVoiceFX) {
      try { window.SmartVoiceFX.progress((aud.currentTime / aud.duration) * 100); } catch (e) {}
    }
  };
  aud.onended = () => {
    tarteelState.isSheikhPlaying = false;
    const icon = document.getElementById('tarteelSheikhHelpIcon');
    if (icon) icon.className = 'fa-solid fa-headphones';
    if (!tarteelState.isRecording && window.SmartVoiceFX) {
      try { window.SmartVoiceFX.completeAyah(); setTimeout(() => { if (!tarteelState.isRecording && !tarteelState.isSheikhPlaying) window.SmartVoiceFX.stop(); }, 540); } catch (e) {}
    }
  };

  const startPlayback = (srcUrl) => {
    aud.src = srcUrl;
    aud.play().then(() => {
      tarteelState.isSheikhPlaying = true;
      const icon = document.getElementById('tarteelSheikhHelpIcon');
      if (icon) icon.className = 'fa-solid fa-pause';
      if (window.SmartVoiceFX && !tarteelState.isRecording) {
        try { window.SmartVoiceFX.start(); } catch (e) {}
      }
    }).catch(err => {
      console.log('Sheikh audio play notice:', err);
    });
  };

  if (window.CornerPlayer && typeof window.CornerPlayer.hydrateCachedAyahBlob === 'function') {
    window.CornerPlayer.hydrateCachedAyahBlob(qari, s, a).then(cachedUrl => {
      startPlayback(cachedUrl || netUrl);
    }).catch(() => startPlayback(netUrl));
  } else {
    startPlayback(netUrl);
  }
}
window.playTarteelSheikhHelp = playTarteelSheikhHelp;

// Settings & Mistakes Modal Functions
function openTarteelMistakesSheet() {
  const modal = document.getElementById('tarteelMistakesSheetModal');
  if (modal) modal.style.display = 'flex';
  renderTarteelMistakesList();
}
window.openTarteelMistakesSheet = openTarteelMistakesSheet;

function closeTarteelMistakesSheet() {
  const modal = document.getElementById('tarteelMistakesSheetModal');
  if (modal) modal.style.display = 'none';
}
window.closeTarteelMistakesSheet = closeTarteelMistakesSheet;

function toggleTarteelSetting(key, input) {
  if (tarteelState.settings) {
    tarteelState.settings[key] = input.checked;
  }
}
window.toggleTarteelSetting = toggleTarteelSetting;

function simulateTarteelMistakeDemo() {
  recordTarteelMistake(tarteelState.surah, tarteelState.targetAyah, 'Test-Fehler / نموونەی هەڵە (Demo)');
  renderTarteelMistakesList();
}
window.simulateTarteelMistakeDemo = simulateTarteelMistakeDemo;

function clearTarteelMistakesLog() {
  tarteelState.mistakesLog = [];
  tarteelState.mistakesCount = 0;
  renderTarteelMistakesList();
  if (typeof showToast === 'function') showToast(getTarteelText('rewindToast'));
}
window.clearTarteelMistakesLog = clearTarteelMistakesLog;

function recordTarteelMistake(surahNum, ayahNum, spoken) {
  tarteelState.mistakesCount++;
  const verses = getTarteelVersesForPage(tarteelState.page);
  const targetV = verses.find(v => v.num === ayahNum && v.surahNum === surahNum);
  const expected = targetV ? targetV.ar : '';

  tarteelState.mistakesLog.unshift({
    surah: surahNum,
    ayah: ayahNum,
    spoken: spoken || '...',
    expected: expected,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  });
  renderTarteelMistakesList();
}

function renderTarteelMistakesList() {
  const container = document.getElementById('tarteelMistakesLiveLogContainer');
  if (!container) return;

  if (!tarteelState.mistakesLog || tarteelState.mistakesLog.length === 0) {
    container.innerHTML = `<div style="text-align: center; color: #64748b; font-size: 0.76rem; padding: 20px;">${getTarteelText('noMistakes')}</div>`;
    return;
  }

  let html = '';
  tarteelState.mistakesLog.slice(0, 15).forEach((m, i) => {
    html += `
      <div style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 10px; padding: 7px 10px; margin-bottom: 6px; font-size: 0.74rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
          <span style="font-weight: 800; color: #fca5a5;">Sure ${m.surah} · Vers ${m.ayah}</span>
          <span style="color: #94a3b8; font-size: 0.64rem;">${m.time}</span>
        </div>
        <div style="color: #f87171; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${getTarteelText('recitedLabel')}: "${m.spoken}"</div>
      </div>
    `;
  });
  container.innerHTML = html;
}

// Master Stateful Quran Aligner Instance for Tarteel Studio
var tarteelAligner = null;
var tarteelAlignedKey = '';

function getCleanTarteelVerseParts(v) {
  if (window.QuranVoiceAI && typeof window.QuranVoiceAI.extractCleanVerseWords === 'function') {
    return window.QuranVoiceAI.extractCleanVerseWords(v);
  }
  let rawAr = (v && v.ar) ? String(v.ar) : '';
  if (v && v.num === 1 && v.surahNum !== 1 && v.surahNum !== 9) {
    rawAr = rawAr.replace(/^بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ\s*/, '')
                 .replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '')
                 .trim();
  }
  const words = rawAr.split(/\s+/).filter(Boolean);
  return { displayWords: words, normWords: words.map(w => normalizeArabicForMatch(w)).filter(Boolean) };
}

function syncTarteelAlignerToTarget(forceReset) {
  if (!window.QuranVoiceAI || typeof window.QuranVoiceAI.createRecitationAligner !== 'function') return null;
  if (!tarteelAligner) {
    tarteelAligner = window.QuranVoiceAI.createRecitationAligner();
  }
  const verses = getTarteelVersesForPage(tarteelState.page);
  const targetV = (verses && verses.find(v => v.num === tarteelState.targetAyah && v.surahNum === tarteelState.surah)) || (verses && verses[0]);
  if (!targetV) return tarteelAligner;

  const key = `${tarteelState.page}:${targetV.surahNum}:${targetV.num}`;
  const currentRev = forceReset ? 0 : (tarteelState.revealedWords[`${targetV.surahNum}:${targetV.num}`] || 0);
  if (forceReset || tarteelAlignedKey !== key) {
    const { normWords } = getCleanTarteelVerseParts(targetV);
    tarteelAligner.setTargetWords(normWords, currentRev);
    tarteelAlignedKey = key;
  }
  return tarteelAligner;
}

// Master Speech Recognition Controller with Smart Next-Ayah Mic Tap
function toggleTarteelRecitation() {
  if (tarteelState.isRecording) {
    stopTarteelRecitation();
  } else {
    const key = `${tarteelState.surah}:${tarteelState.targetAyah}`;
    if (tarteelState.reciteMode === 'single' && tarteelState.revealed[key]) {
      const verses = getTarteelVersesForPage(tarteelState.page);
      const curIdx = verses.findIndex(v => v.num === tarteelState.targetAyah && v.surahNum === tarteelState.surah);
      if (curIdx >= 0 && curIdx < verses.length - 1) {
        tarteelState.targetAyah = verses[curIdx + 1].num;
        tarteelState.surah = verses[curIdx + 1].surahNum;
      } else if (tarteelState.page < 604) {
        changeTarteelPage(tarteelState.page + 1);
      }
      syncTarteelAlignerToTarget(true);
      renderTarteelMushafPage();
    }
    startTarteelRecitation();
  }
}
window.toggleTarteelRecitation = toggleTarteelRecitation;

// When the reciter moves on to a later ayah while the aligner is still pinned to
// an earlier one, detect the jump from the spoken words instead of freezing.
function v3ScoreVerseForTokens(verse, tokens) {
  const { normWords } = getCleanTarteelVerseParts(verse);
  if (!normWords || !normWords.length || !tokens || !tokens.length) return 0;
  const set = new Set(normWords);
  const seen = new Set();
  for (const t of tokens) {
    if (set.has(t)) seen.add(t);
  }
  return seen.size / normWords.length;
}

function v3GuessSpokenVerse(tokens) {
  const verses = getTarteelVersesForPage(tarteelState.page) || [];
  let best = null;
  for (const v of verses) {
    const s = v3ScoreVerseForTokens(v, tokens);
    if (!best || s > best.score) best = { verse: v, score: s };
  }
  return best;
}

// V3.2 — near-complete healing. Reciters usually stop right before the ayah-end
// marker; if the last one or two words are not recognised the cursor used to stay
// pinned there forever ("stuck at the circled marker"). These helpers finish the
// ayah instead of freezing.
let v3AyahSilenceTimer = null;
function v3ClearAyahSilenceTimer() {
  if (v3AyahSilenceTimer) { clearTimeout(v3AyahSilenceTimer); v3AyahSilenceTimer = null; }
}
function v3ArmAyahSilenceHeal(targetV, totalWords, rawText) {
  v3ClearAyahSilenceTimer();
  if (!targetV || !totalWords || totalWords < 3) return;
  const key = targetV.surahNum + ':' + targetV.num;
  v3AyahSilenceTimer = setTimeout(() => {
    v3AyahSilenceTimer = null;
    if (!tarteelState.isRecording) return;
    if ((tarteelState.surah + ':' + tarteelState.targetAyah) !== key) return;
    const revealed = tarteelState.revealedWords[key] || 0;
    const remaining = totalWords - revealed;
    // 1–2 words left is the classic "stopped at the ayah-end marker" case.
    if (revealed < 2 || remaining < 1 || remaining > 2) return;
    tarteelState.revealedWords[key] = totalWords;
    updateProgressiveWordDOM(targetV.surahNum, targetV.num, revealed, totalWords);
    onAyahSuccessfullyRecognized(targetV, rawText || '');
  }, 8500);
}

// Unified Stateful Delta-Token Stream Handler (Groq Whisper, Tarteel Offline WASM & Google Live)
function feedTarteelDeltaTokens(deltaTokens, rawDisplayText) {
  if (!tarteelState.isRecording && !window._qvai_flushing) return;
  if (!deltaTokens || deltaTokens.length === 0) return;

  const liveText = document.getElementById('tarteelSpeechLiveText');
  const scoreBadge = document.getElementById('tarteelMatchScoreBadge');

  if (liveText && rawDisplayText) {
    liveText.textContent = rawDisplayText;
  }

  let tokensQueue = deltaTokens.slice();
  let safetyGuard = 0;

  while (tokensQueue.length > 0 && safetyGuard++ < 12) {
    const verses = getTarteelVersesForPage(tarteelState.page);
    const targetV = (verses && verses.find(v => v.num === tarteelState.targetAyah && v.surahNum === tarteelState.surah)) || (verses && verses[0]);
    if (!targetV) break;

    const targetKey = `${targetV.surahNum}:${targetV.num}`;
    const currentRevealed = tarteelState.revealedWords[targetKey] || 0;
    const aligner = syncTarteelAlignerToTarget(false);
    if (!aligner) break;

    const allowOpeningBasmalah = (targetV.num === 1 && targetV.surahNum !== 1 && targetV.surahNum !== 9);
    const res = aligner.feedTokens(tokensQueue, { allowOpeningBasmalah });

    // Friendly confirmation when user recites Basmalah / Isti'adhah before Ayah 1 (e.g. Surah Al-Baqarah before الم)
    if ((res.sawBasmalah || res.sawIstiadhah) && res.matchedWords === 0 && !res.isComplete) {
      if (liveText) {
        liveText.textContent = res.sawBasmalah
          ? 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ✓'
          : 'أَعُوذُ بِٱللَّهِ مِنَ ٱلشَّيْطَانِ ٱلرَّجِيمِ ✓';
      }
      const bRow = document.getElementById('tarteelBismillahRow');
      if (bRow && res.sawBasmalah) {
        bRow.style.color = '#10b981';
        bRow.style.transition = 'color 0.3s ease';
      }
    }

    if (res.matchedWords > currentRevealed) {
      tarteelState.revealedWords[targetKey] = res.matchedWords;
      playTarteelTone('wordSuccess');
      updateProgressiveWordDOM(targetV.surahNum, targetV.num, currentRevealed, res.matchedWords);
      v3ArmAyahSilenceHeal(targetV, res.totalWords, rawDisplayText);
    }

    /* r111: drive the green progress ring & equalizer burst from matchedWords */
    if (window.SmartVoiceFX) {
      try {
        window.SmartVoiceFX.voiceBurst();
        if (res.totalWords) {
          window.SmartVoiceFX.progress((res.matchedWords / res.totalWords) * 100);
        }
      } catch (e) {}
    }

    if (scoreBadge) {
      scoreBadge.textContent = getTarteelText('wordProgressBadge', res.matchedWords, res.totalWords);
      scoreBadge.style.background = res.isComplete ? 'rgba(16,185,129,0.35)' : (res.didBacktrack ? 'rgba(56,189,248,0.35)' : 'rgba(56,189,248,0.25)');
      scoreBadge.style.color = res.isComplete ? '#34d399' : '#38bdf8';
    }

    if (res.isComplete) {
      const carryTokens = res.remainingTokens || [];
      onAyahSuccessfullyRecognized(targetV, rawDisplayText || tokensQueue.join(' '));
      if (tarteelState.reciteMode === 'single' || !tarteelState.isRecording) {
        break;
      }
      tokensQueue = carryTokens;
    } else {
      // No word progress on the pinned ayah: if the reciter clearly moved on to a
      // LATER verse, follow them instead of staying locked on the old target.
      const guess = v3GuessSpokenVerse(tokensQueue);
      if (guess && guess.score >= 0.6) {
        const sameTarget = (guess.verse.num === targetV.num && guess.verse.surahNum === targetV.surahNum);
        const targetScore = v3ScoreVerseForTokens(targetV, tokensQueue);
        if (!sameTarget && targetScore <= 0.35) {
          tarteelState.surah = guess.verse.surahNum;
          tarteelState.targetAyah = guess.verse.num;
          tarteelAlignedKey = '';
          syncTarteelAlignerToTarget(true);
          onAyahSuccessfullyRecognized(guess.verse, rawDisplayText || tokensQueue.join(' '));
          if (tarteelState.isRecording && tarteelState.reciteMode === 'continuous') {
            tokensQueue = [];
            continue;
          }
        }
      }

      // Nearly finished (1–2 words left) but the stream only repeats words we
      // already matched: count consecutive stalls and close the ayah so the
      // highlighter can move on instead of freezing on the ayah-end marker.
      const remainingWords = res.totalWords - res.matchedWords;
      if (res.matchedWords >= 2 && remainingWords >= 1 && remainingWords <= 2) {
        tarteelState._nearStall = tarteelState._nearStall || {};
        tarteelState._nearStall[targetKey] = (tarteelState._nearStall[targetKey] || 0) + 1;
        if (tarteelState._nearStall[targetKey] >= 3) {
          delete tarteelState._nearStall[targetKey];
          v3ClearAyahSilenceTimer();
          tarteelState.revealedWords[targetKey] = res.totalWords;
          updateProgressiveWordDOM(targetV.surahNum, targetV.num, res.matchedWords, res.totalWords);
          onAyahSuccessfullyRecognized(targetV, rawDisplayText || tokensQueue.join(' '));
          if (tarteelState.reciteMode === 'single' || !tarteelState.isRecording) break;
          tokensQueue = [];
          continue;
        }
      } else if (tarteelState._nearStall) {
        delete tarteelState._nearStall[targetKey];
      }
      break;
    }
  }
}
window.feedTarteelDeltaTokens = feedTarteelDeltaTokens;

function handleTarteelSpokenStream(fullSessionSpoken, latestChunk) {
  const txt = latestChunk || fullSessionSpoken || '';
  if (!txt || !window.QuranVoiceAI) return;
  const toks = window.QuranVoiceAI.tokenizeQuranText(txt);
  feedTarteelDeltaTokens(toks, txt);
}
window.handleTarteelSpokenStream = handleTarteelSpokenStream;
window.processTarteelSpokenText = function(text) {
  handleTarteelSpokenStream(text, text);
};

function startTarteelRecitation() {
  tarteelState.isRecording = true;
  tarteelState.userStopped = false;
  tarteelState.isPacingPause = false;
  tarteelState.timerSeconds = 0;
  tarteelState.ignoreSpeechBeforeTime = 0;
  syncTarteelAlignerToTarget(false);

  const fab = document.getElementById('tarteelEmeraldFab');
  const fabIcon = document.getElementById('tarteelEmeraldFabIcon');
  const timerPill = document.getElementById('tarteelTimerPill');
  const timerDigits = document.getElementById('tarteelTimerNumbers');
  const bubble = document.getElementById('tarteelSpeechBubble');
  const liveText = document.getElementById('tarteelSpeechLiveText');
  const scoreBadge = document.getElementById('tarteelMatchScoreBadge');

  if (fab) fab.classList.add('recording');
  if (fabIcon) fabIcon.className = 'fa-solid fa-stop';
  if (timerPill) timerPill.style.display = 'flex';
  if (bubble) bubble.style.display = 'flex';
  if (liveText) liveText.textContent = getTarteelText('listening');
  if (scoreBadge) {
    scoreBadge.textContent = getTarteelText('listeningShort');
    scoreBadge.style.background = 'rgba(16,185,129,0.25)';
    scoreBadge.style.color = '#34d399';
  }
  /* r110 visual FX: status capsule + FAB halo + live wave */
  const headlineStart = document.getElementById('tarteelStatusHeadline');
  if (headlineStart) headlineStart.textContent = getTarteelMicHeadline(true);
  if (window.SmartVoiceFX) { try { window.SmartVoiceFX.start(); } catch (e) {} }

  if (tarteelState.timerInterval) clearInterval(tarteelState.timerInterval);
  tarteelState.timerInterval = setInterval(() => {
    tarteelState.timerSeconds++;
    const m = String(Math.floor(tarteelState.timerSeconds / 60)).padStart(2, '0');
    const s = String(tarteelState.timerSeconds % 60).padStart(2, '0');
    if (timerDigits) timerDigits.textContent = `${m}:${s}`;
  }, 1000);

  updateTarteelStatusText(getTarteelText(tarteelState.reciteMode === 'single' ? 'singleModeDesc' : 'contModeDesc', tarteelState.targetAyah));

  if (window.QuranVoiceAI && typeof window.QuranVoiceAI.startListening === 'function') {
    window.QuranVoiceAI.startListening({
      onStart: () => {},
      pickBestAlternative: (alts) => {
        if (!alts || alts.length <= 1 || !tarteelAligner) return alts ? alts[0] : '';
        const verses = getTarteelVersesForPage(tarteelState.page);
        const targetV = (verses && verses.find(v => v.num === tarteelState.targetAyah && v.surahNum === tarteelState.surah)) || (verses && verses[0]);
        if (!targetV) return alts[0];
        const { normWords } = getCleanTarteelVerseParts(targetV);
        const st = tarteelAligner.getState();
        const expectedWord = normWords[st.cursor];
        if (!expectedWord) return alts[0];
        for (let i = 0; i < alts.length; i++) {
          const toks = window.QuranVoiceAI.tokenizeQuranText(alts[i]);
          if (toks.some(tk => window.QuranVoiceAI.doQuranWordsMatch(tk, expectedWord))) {
            return alts[i];
          }
        }
        return alts[0];
      },
      onDeltaTokens: (deltaTokens, isFinal, rawText) => {
        feedTarteelDeltaTokens(deltaTokens, rawText);
      },
      onError: (err) => {
        console.warn('Tarteel Voice AI error:', err);
        if (err === 'not-allowed') {
          if (typeof showToast === 'function') showToast(getTarteelText('micDeniedError'));
          if (window.SmartVoiceFX) { try { window.SmartVoiceFX.error('not-allowed'); } catch (e) {} }
          stopTarteelRecitation();
        } else {
          /* r105: surface every other engine error in the status capsule instead of staying
             silent (network down, model not installed, no speech …). Recording is kept alive,
             except for a missing model, which cannot recover without user action. */
          if (window.SmartVoiceFX) { try { window.SmartVoiceFX.error(String(err)); } catch (e) {} }
          if (/model/i.test(String(err))) {
            stopTarteelRecitation();
            if (typeof showToast === 'function') showToast(getTarteelText('micDeniedError'));
          }
        }
      },
      onEnd: () => {}
    });
  }
}
window.startTarteelRecitation = startTarteelRecitation;

// Instant Zero-Gap Ayah Completion & Auto-Advance Handler
function onAyahSuccessfullyRecognized(targetV, spoken) {
  const key = `${targetV.surahNum}:${targetV.num}`;
  const { displayWords } = getCleanTarteelVerseParts(targetV);
  tarteelState.revealed[key] = true;
  tarteelState.revealedWords[key] = displayWords.length;

  if (window.SmartVoiceFX) {
    try { window.SmartVoiceFX.completeAyah(); } catch (e) {}
  }

  if (tarteelState.settings.soundOnMistake) {
    playTarteelTone('success');
  }

  if (navigator.vibrate) {
    try { navigator.vibrate([35, 25, 35]); } catch(e){}
  }

  const verses = getTarteelVersesForPage(tarteelState.page);
  const curIdx = verses.findIndex(v => v.num === targetV.num && v.surahNum === targetV.surahNum);
  const modeDescKey = (tarteelState.reciteMode === 'single') ? 'singleModeDesc' : 'contModeDesc';

  if (tarteelState._svAdvanceTimer) {
    clearTimeout(tarteelState._svAdvanceTimer);
    tarteelState._svAdvanceTimer = null;
  }

  // Seamless continuous auto-advance in BOTH Single-Verse Focus Mode and Full-Page Mode!
  if (curIdx >= 0 && curIdx < verses.length - 1) {
    tarteelState.targetAyah = verses[curIdx + 1].num;
    tarteelState.surah = verses[curIdx + 1].surahNum;
    const nextKey = `${tarteelState.surah}:${tarteelState.targetAyah}`;
    if (tarteelState.reciteMode === 'single') {
      delete tarteelState.revealed[nextKey];
      delete tarteelState.revealedWords[nextKey];
    }
    syncTarteelAlignerToTarget(true);
    if (tarteelState.reciteMode === 'single') {
      // Brief 280ms golden completion beat before crossfading to the next verse (aligner is ALREADY listening!)
      tarteelState._svAdvanceTimer = setTimeout(() => {
        tarteelState._svAdvanceTimer = null;
        renderTarteelMushafPage();
      }, 280);
    } else {
      renderTarteelMushafPage();
    }
    updateTarteelStatusText(getTarteelText('matchSuccess', targetV.num) + ' · ' + getTarteelText(modeDescKey, tarteelState.targetAyah), true);
  } else if (tarteelState.page < 604) {
    playTarteelTone('pageComplete');
    updateTarteelStatusText(getTarteelText('pageComplete', tarteelState.page), true);
    if (typeof showToast === 'function') {
      showToast(getTarteelText('pageComplete', tarteelState.page));
    }
    changeTarteelPage(tarteelState.page + 1);
    syncTarteelAlignerToTarget(true);
  } else {
    renderTarteelMushafPage();
  }
}

// Mistake Handler
function onAyahRecitationMistake(targetV, spoken, accuracyPct) {
  recordTarteelMistake(targetV.surahNum, targetV.num, spoken);

  if (tarteelState.settings.soundOnMistake) {
    playTarteelTone('mistake');
  }

  updateTarteelStatusText(getTarteelText('matchMistake', targetV.num, accuracyPct), false, true);

  if (tarteelState.settings.autoSheikhCorrection) {
    playTarteelSheikhHelp();
  }
}

function stopTarteelRecitation(autoStopped) {
  if (!autoStopped) tarteelState.userStopped = true;
  tarteelState.isRecording = false;
  tarteelState.isPacingPause = false;

  const fab = document.getElementById('tarteelEmeraldFab');
  const fabIcon = document.getElementById('tarteelEmeraldFabIcon');
  const timerPill = document.getElementById('tarteelTimerPill');
  const bubble = document.getElementById('tarteelSpeechBubble');

  if (fab) {
    fab.classList.remove('recording');
    fab.style.transform = 'scale(1)';
  }
  if (fabIcon) fabIcon.className = 'fa-solid fa-microphone';
  if (timerPill) timerPill.style.display = 'none';
  if (bubble) bubble.style.display = 'none';
  /* r110 visual FX: reset capsule + halo + wave */
  const headlineStop = document.getElementById('tarteelStatusHeadline');
  if (headlineStop) headlineStop.textContent = getTarteelMicHeadline(false);
  if (window.SmartVoiceFX) { try { window.SmartVoiceFX.stop(); } catch (e) {} }

  if (tarteelState.timerInterval) {
    clearInterval(tarteelState.timerInterval);
    tarteelState.timerInterval = null;
  }
  if (window.QuranVoiceAI) {
    try { window.QuranVoiceAI.stopListening(); } catch(e){}
  }
  if (tarteelState.speechRecognizer) {
    try { tarteelState.speechRecognizer.stop(); } catch(e){}
    tarteelState.speechRecognizer = null;
  }
}
window.stopTarteelRecitation = stopTarteelRecitation;

// Initialization & Mushaf Page Rendering (Word-by-Word Live Reveal Support)
function initTarteelStudio() {
  if (typeof tarteelState.page !== 'number' || tarteelState.page < 1) {
    tarteelState.page = 1;
  }
  if (typeof tarteelState.svStrictVeil !== 'boolean') {
    try { tarteelState.svStrictVeil = localStorage.getItem('tarteel_sv_veil') === '1'; } catch (e) { tarteelState.svStrictVeil = false; }
  }
  const verses = getTarteelVersesForPage(tarteelState.page);
  if (verses && verses.length > 0) {
    const stillOnPage = verses.some(v => v.surahNum === tarteelState.surah && v.num === tarteelState.targetAyah);
    if (!stillOnPage) {
      tarteelState.surah = verses[0].surahNum;
      tarteelState.targetAyah = verses[0].num;
    }
  }
  if (!tarteelState.reciteMode) {
    tarteelState.reciteMode = 'continuous';
  }
  syncTarteelAlignerToTarget(false);
  if (typeof syncTarteelQariLabel === 'function') syncTarteelQariLabel();
  renderTarteelMushafPage();
  setTarteelReciteMode(tarteelState.reciteMode || 'continuous');
}
window.initTarteelStudio = initTarteelStudio;

function getTarteelVersesForPage(pageNum) {
  const p = Math.max(1, Math.min(604, pageNum));
  if (typeof QURAN_ALL_PAGES !== 'undefined' && QURAN_ALL_PAGES[p]) {
    return QURAN_ALL_PAGES[p];
  }
  if (typeof getPageVerses === 'function') {
    const res = getPageVerses(p);
    if (res && res.length > 0) return res;
  }
  if (typeof getVersesForSurah === 'function') {
    return getVersesForSurah(tarteelState.surah || 1);
  }
  return [];
}
window.getTarteelVersesForPage = getTarteelVersesForPage;

function updateProgressiveWordDOM(surahNum, ayahNum, prevCount, newCount) {
  if (tarteelState._svAdvanceTimer) {
    clearTimeout(tarteelState._svAdvanceTimer);
    tarteelState._svAdvanceTimer = null;
    renderTarteelMushafPage();
  }
  for (let w = prevCount; w < newCount; w++) {
    const el = document.getElementById(`tarteelWord_${surahNum}_${ayahNum}_${w}`);
    if (el) {
      el.classList.remove('hidden');
      el.classList.add('revealed');
      const textSpan = el.querySelector('.tarteel-word-text');
      const dashSpan = el.querySelector('.tarteel-word-dash');
      if (textSpan) {
        textSpan.style.display = 'inline';
        textSpan.style.animation = 'tarteelWordPop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)';
      }
      if (dashSpan) dashSpan.style.display = 'none';
    }
  }
  const nextEl = document.getElementById(`tarteelWord_${surahNum}_${ayahNum}_${newCount}`);
  if (nextEl) {
    const nextDash = nextEl.querySelector('.tarteel-word-dash');
    if (nextDash) {
      nextDash.style.borderBottom = '2.5px solid #10b981';
    }
  }

  // Update Frameless Single-Verse Stage words in real time (Gold recited + Active word with golden beam!)
  const svStage = document.getElementById('tarteelSingleArabic');
  if (svStage) {
    const allSvWords = svStage.querySelectorAll(`[data-sv-ayah="${surahNum}:${ayahNum}"]`);
    allSvWords.forEach((wEl, idx) => {
      wEl.classList.remove('recited', 'active-word', 'upcoming', 'veiled');
      if (idx < newCount - 1) {
        wEl.classList.add('recited');
      } else if (idx === newCount - 1 && newCount > 0) {
        wEl.classList.add('active-word');
      } else {
        wEl.classList.add('upcoming');
        if (tarteelState.svStrictVeil) wEl.classList.add('veiled');
      }
    });
  }
}
window.updateProgressiveWordDOM = updateProgressiveWordDOM;

function getSurahVerseCount(surahInfo) {
  if (!surahInfo) return 7;
  if (surahInfo.versesCount) return surahInfo.versesCount;
  if (surahInfo.ayahCount) return surahInfo.ayahCount;
  if (typeof getVersesForSurah === 'function') {
    const list = getVersesForSurah(surahInfo.id);
    if (list && list.length) return list.length;
  }
  return 7;
}

function renderTarteelSingleVerseStage(verses, curSurahId, surahInfo) {
  const arBox = document.getElementById('tarteelSingleArabic');
  const trBox = document.getElementById('tarteelSingleTranslation');
  const metaLbl = document.getElementById('tarteelSingleMetaLabel');
  const basmBox = document.getElementById('tarteelSingleBasmalah');
  if (!arBox) return;

  const targetV = verses.find(v => v.num === tarteelState.targetAyah && v.surahNum === tarteelState.surah) || verses[0];
  if (!targetV) return;

  const sInfo = (typeof ALL_114_SURAHS !== 'undefined' && ALL_114_SURAHS.find(s => s.id === targetV.surahNum)) || surahInfo;
  const totalV = getSurahVerseCount(sInfo);
  const sArTitle = sInfo && sInfo.arabic ? (sInfo.arabic.startsWith('سُورَةُ') ? sInfo.arabic : `سُورَةُ ${sInfo.arabic}`) : '';

  let lang = 'de';
  try {
    lang = localStorage.getItem('quran_app_language') || (typeof currentAppLanguage !== 'undefined' ? currentAppLanguage : null) || 'de';
  } catch (e) {}
  const versWord = lang === 'ku' ? 'ئایەت' : (lang === 'ar' ? 'الآية' : (lang === 'fa' ? 'آیه' : 'Vers'));

  if (metaLbl) {
    metaLbl.textContent = `${sArTitle} · ${versWord} ${targetV.num} / ${totalV}`;
  }
  if (basmBox) {
    basmBox.style.display = (targetV.num === 1 && targetV.surahNum !== 1 && targetV.surahNum !== 9) ? 'block' : 'none';
  }

  const key = `${targetV.surahNum}:${targetV.num}`;
  const { displayWords } = getCleanTarteelVerseParts(targetV);
  const revealedCount = tarteelState.revealedWords[key] || 0;

  let svHtml = '';
  displayWords.forEach((w, idx) => {
    const cleanW = (typeof cleanArabicText === 'function') ? cleanArabicText(w) : w;
    let cls = 'sv-word ';
    if (idx < revealedCount - 1) {
      cls += 'recited';
    } else if (idx === revealedCount - 1 && revealedCount > 0) {
      cls += 'active-word';
    } else {
      cls += 'upcoming' + (tarteelState.svStrictVeil ? ' veiled' : '');
    }
    svHtml += `<span id="tarteelSingleWord_${targetV.surahNum}_${targetV.num}_${idx}" data-sv-ayah="${key}" class="${cls}">${cleanW}</span> `;
  });
  arBox.innerHTML = svHtml;

  if (trBox) {
    let trText = '';
    if (lang === 'ku') {
      trText = targetV.ku || (window.KURDISH_TAFSIR_DATA && window.KURDISH_TAFSIR_DATA[targetV.surahNum] && window.KURDISH_TAFSIR_DATA[targetV.surahNum][targetV.num]) || targetV.de || '';
    } else {
      trText = targetV.de || targetV.ku || '';
    }
    trBox.textContent = trText;
    trBox.dir = (lang === 'ku' || lang === 'ar' || lang === 'fa') ? 'rtl' : 'ltr';
  }
}

function renderTarteelMushafPage() {
  const stage = document.getElementById('tarteelFlowingVersesStage');
  const frameTitle = document.getElementById('tarteelSurahArabicTitle');
  const bismillahRow = document.getElementById('tarteelBismillahRow');
  const eyeIcon = document.getElementById('tarteelCenterEyeIcon');
  if (!stage) return;

  const verses = getTarteelVersesForPage(tarteelState.page);
  if (!verses || verses.length === 0) {
    stage.innerHTML = '<div style="text-align: center; color: #94a3b8; padding: 40px;">...</div>';
    return;
  }

  // The remembered target must exist on the visible page, otherwise nothing is
  // ever highlighted and the aligner waits on an ayah that is no longer shown
  // (this is what made recognition look "locked" after changing page/surah).
  const targetOnPage = verses.some(v => v.num === tarteelState.targetAyah && v.surahNum === tarteelState.surah);
  if (!targetOnPage) {
    tarteelState.surah = verses[0].surahNum;
    tarteelState.targetAyah = verses[0].num;
    tarteelAlignedKey = '';
    if (typeof syncTarteelAlignerToTarget === 'function') syncTarteelAlignerToTarget(true);
  }

  const firstV = verses[0];
  const curSurahId = tarteelState.surah || (firstV && firstV.surahNum) || 1;
  tarteelState.surah = curSurahId;
  const isSurahStart = (firstV && firstV.num === 1);

  let activeSurahInfo = null;
  if (typeof ALL_114_SURAHS !== 'undefined') {
    const targetVForHdr = verses.find(v => v.num === tarteelState.targetAyah && v.surahNum === tarteelState.surah) || firstV;
    const hdrSurahId = (targetVForHdr && targetVForHdr.surahNum) ? targetVForHdr.surahNum : curSurahId;
    const surahInfo = ALL_114_SURAHS.find(s => s.id === hdrSurahId) || ALL_114_SURAHS[0];
    activeSurahInfo = surahInfo;
    const sArabic = surahInfo.arabic || surahInfo.name || '';
    const vCount = getSurahVerseCount(surahInfo);
    if (frameTitle) {
      frameTitle.textContent = sArabic.startsWith('سُورَةُ') ? sArabic : `سُورَةُ ${sArabic}`;
    }
    const trigLbl = document.getElementById('tarteelSurahTriggerLabel');
    if (trigLbl) {
      trigLbl.textContent = `${surahInfo.name} · ${vCount}`;
      trigLbl.title = `${surahInfo.name} (${surahInfo.arabic}) · ${vCount} Verse`;
    }
  }

  const pInput = document.getElementById('tarteelPageInput');
  if (pInput) pInput.value = tarteelState.page;
  const prevPBtn = document.getElementById('tarteelPrevPageBtn');
  const nextPBtn = document.getElementById('tarteelNextPageBtn');
  if (prevPBtn) {
    prevPBtn.style.opacity = tarteelState.page <= 1 ? '0.28' : '1';
    prevPBtn.style.pointerEvents = tarteelState.page <= 1 ? 'none' : 'auto';
  }
  if (nextPBtn) {
    nextPBtn.style.opacity = tarteelState.page >= 604 ? '0.28' : '1';
    nextPBtn.style.pointerEvents = tarteelState.page >= 604 ? 'none' : 'auto';
  }

  if (bismillahRow) {
    bismillahRow.style.display = (isSurahStart && curSurahId !== 9 && curSurahId !== 1) ? 'block' : 'none';
    bismillahRow.style.color = '';
  }

  const isSingleView = (tarteelState.reciteMode === 'single');
  const isHideActive = isSingleView ? !!tarteelState.svStrictVeil : !!tarteelState.hideMode;
  if (eyeIcon) {
    eyeIcon.className = isHideActive ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
  }
  const readBtn = document.getElementById('tarteelBtnReadingToggle');
  const eyeBtn = document.getElementById('tarteelBtnEyeToggle');
  if (readBtn) readBtn.classList.toggle('active-tool', !isHideActive);
  if (eyeBtn) eyeBtn.classList.toggle('active-tool', isHideActive);

  renderTarteelSingleVerseStage(verses, curSurahId, activeSurahInfo);

  function buildOrnateRosette(numStr, stateCls) {
    return `<span class="tarteel-rosette-icon ${stateCls}">`
      + `<svg viewBox="0 0 36 36" class="rosette-svg" aria-hidden="true">`
      + `<rect x="6.5" y="6.5" width="23" height="23" rx="2" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-width="1.45"/>`
      + `<rect x="6.5" y="6.5" width="23" height="23" rx="2" transform="rotate(45 18 18)" fill="#fbf6e8" stroke="currentColor" stroke-width="1.45"/>`
      + `<circle cx="18" cy="18" r="9.4" fill="#fdfaf0" stroke="currentColor" stroke-width="1.15"/>`
      + `</svg>`
      + `<span class="rosette-num">${numStr}</span>`
      + `</span>`;
  }

  let html = '';
  verses.forEach(v => {
    const key = `${v.surahNum}:${v.num}`;
    const isFullyRevealed = (!tarteelState.hideMode) || (!!tarteelState.revealed[key]);
    const isTarget = (v.num === tarteelState.targetAyah && v.surahNum === tarteelState.surah);

    // Identical word extraction used by both DOM and Alignment Engine!
    const { displayWords } = getCleanTarteelVerseParts(v);
    const rosetteAr = (typeof toArDigits === 'function') ? toArDigits(v.num) : v.num;
    const revealedCount = tarteelState.revealedWords[key] || 0;
    const rosetteCls = isTarget ? 'is-target' : (isFullyRevealed ? 'is-revealed' : '');

    if (isFullyRevealed) {
      let cleanAr = (typeof cleanArabicText === 'function') ? cleanArabicText(displayWords.join(' ')) : displayWords.join(' ');
      // Waqf signs stay glued to the preceding word (no-break narrow space) instead of floating alone.
      cleanAr = cleanAr.replace(/\s+([\u06D6-\u06DC])(?=\s|$)/g, '\u202F$1');
      // Last word + verse medallion never split across lines (no orphan medallion at line start).
      const tailMatch = cleanAr.match(/^([\s\S]*?)(\S+)\s*$/);
      const headAr = tailMatch ? tailMatch[1] : '';
      const lastAr = tailMatch ? tailMatch[2] : cleanAr;
      html += '<span class="tarteel-verse-inline ' + (isTarget ? 'active-target' : '') + '" onclick="selectTarteelTargetAyah(' + v.surahNum + ', ' + v.num + ')" title="Vers ' + v.num + '">'
        + headAr + '<span class="tarteel-tail">' + lastAr + buildOrnateRosette(rosetteAr, rosetteCls) + '</span></span> ';
    } else {
      let wordsHtml = '';
      let tailUnitHtml = '';
      displayWords.forEach((w, wIdx) => {
        const isWordRevealed = (wIdx < revealedCount);
        const cleanW = (typeof cleanArabicText === 'function') ? cleanArabicText(w) : w;
        const dashWidth = Math.max(26, Math.min(72, w.length * 10));
        const isNextExpected = (isTarget && wIdx === revealedCount);

        const isLastWord = (wIdx === displayWords.length - 1);
        const unitHtml = `
          <span id="tarteelWord_${v.surahNum}_${v.num}_${wIdx}" class="tarteel-word-unit ${isWordRevealed ? 'revealed' : 'hidden'}">
            <span class="tarteel-word-text" style="display: ${isWordRevealed ? 'inline' : 'none'};">${cleanW}</span>
            <span class="tarteel-word-dash" style="display: ${isWordRevealed ? 'none' : 'inline-block'}; width: ${dashWidth}px; height: 14px; border-bottom: ${isNextExpected ? '2.8px solid #158058' : '2px dotted #8a7f6d'};"></span>
          </span>
        `;
        if (isLastWord) tailUnitHtml = unitHtml; else wordsHtml += unitHtml;
      });

      html += '<span class="tarteel-verse-blank ' + (isTarget ? 'active-target' : '') + '" onclick="selectTarteelTargetAyah(' + v.surahNum + ', ' + v.num + ')" title="Vers ' + v.num + '">'
        + wordsHtml + '<span class="tarteel-tail">' + tailUnitHtml + buildOrnateRosette(rosetteAr, rosetteCls) + '</span></span> ';
    }
  });

  stage.innerHTML = html;
  if (window.QkHub && typeof window.QkHub.syncStarState === 'function') {
    try { window.QkHub.syncStarState(); } catch (e) {}
  }
}
window.renderTarteelMushafPage = renderTarteelMushafPage;

function selectTarteelTargetAyah(surahNum, ayahNum) {
  tarteelState.surah = surahNum;
  tarteelState.targetAyah = ayahNum;
  syncTarteelAlignerToTarget(false);

  renderTarteelMushafPage();
  if (window.SmartVoiceFX && tarteelState.isRecording) {
    try { window.SmartVoiceFX.progress(0); } catch (e) {}
  }
  updateTarteelStatusText(getTarteelText(tarteelState.reciteMode === 'single' ? 'singleModeDesc' : 'contModeDesc', ayahNum));
}
window.selectTarteelTargetAyah = selectTarteelTargetAyah;

function findMushafPageForSurahAyah(surahId, ayahNum) {
  const sId = parseInt(surahId, 10) || 1;
  const aNum = parseInt(ayahNum, 10) || 1;
  if (typeof QURAN_ALL_PAGES !== 'undefined') {
    for (let p = 1; p <= 604; p++) {
      const list = QURAN_ALL_PAGES[p];
      if (list && list.some(v => v.surahNum === sId && v.num === aNum)) {
        return p;
      }
    }
  }
  const s = (typeof ALL_114_SURAHS !== 'undefined') ? ALL_114_SURAHS.find(item => item.id === sId) : null;
  return (s && s.startPage) ? s.startPage : 1;
}

function jumpTarteelToSurahAyah(surahId, ayahNum) {
  const sId = parseInt(surahId, 10) || 1;
  const aNum = parseInt(ayahNum, 10) || 1;
  const pageNum = findMushafPageForSurahAyah(sId, aNum);

  tarteelState.page = pageNum;
  tarteelState.surah = sId;
  tarteelState.targetAyah = aNum;
  tarteelState.revealed = {};
  tarteelState.revealedWords = {};
  tarteelAlignedKey = '';
  syncTarteelAlignerToTarget(true);

  const s = (typeof ALL_114_SURAHS !== 'undefined') ? ALL_114_SURAHS.find(item => item.id === sId) : null;
  const trigLbl = document.getElementById('tarteelSurahTriggerLabel');
  if (trigLbl && s) {
    const vCount = getSurahVerseCount(s);
    trigLbl.textContent = `${s.name} · ${vCount}`;
    trigLbl.title = `${s.name} (${s.arabic}) · ${vCount} Verse`;
  }

  renderTarteelMushafPage();
  if (window.SmartVoiceFX) {
    try { window.SmartVoiceFX.progress(0); } catch (e) {}
  }
  updateTarteelStatusText(getTarteelText(tarteelState.reciteMode === 'single' ? 'singleModeDesc' : 'contModeDesc', aNum));
}
window.jumpTarteelToSurahAyah = jumpTarteelToSurahAyah;

function handleTarteelTopBack() {
  if (window.QkL && typeof window.QkL.closeTop === 'function') {
    const openOv = document.getElementById('qkSurahOv') || document.getElementById('qkMemOv') || document.getElementById('cpQariOv');
    if (openOv) {
      window.QkL.closeTop(true);
      return;
    }
  }
  if (tarteelState.isRecording) {
    try { stopTarteelRecitation(); } catch (e) {}
  }
  if (tarteelState.isSheikhPlaying && tarteelState.sheikhAudio) {
    try { tarteelState.sheikhAudio.pause(); tarteelState.isSheikhPlaying = false; } catch (e) {}
  }
  if (typeof window.switchMainTab === 'function') {
    window.switchMainTab('home');
  }
}
window.handleTarteelTopBack = handleTarteelTopBack;

function returnFromQuizToRecitation() {
  if (window.QkL && typeof window.QkL.closeTop === 'function') {
    const openOv = document.getElementById('qkSurahOv') || document.getElementById('qkMemOv') || document.getElementById('cpQariOv');
    if (openOv) {
      window.QkL.closeTop(true);
      return;
    }
  }
  if (typeof window.stopSheikhQuizAllAudio === 'function') {
    try { window.stopSheikhQuizAllAudio(); } catch (e) {}
  }
  if (window.sheikhQuizState && window.sheikhQuizState.promptAudio) {
    try { window.sheikhQuizState.promptAudio.pause(); } catch (e) {}
  }
  if (typeof window.switchMainTab === 'function') {
    window.switchMainTab('micTest');
  }
}
window.returnFromQuizToRecitation = returnFromQuizToRecitation;

function openQuizJadeSurahPicker() {
  if (window.QkHub && typeof window.QkHub.openSurahSheet === 'function') {
    const curS = (window.sheikhQuizState && window.sheikhQuizState.selectedSurah) || 1;
    window.__qkSurahActiveId = curS;
    window.__qkSurahOnlyHook = true;
    window.__qkSurahHook = function (sId, aId, fromWord) {
      if (fromWord && typeof window.setSheikhQuizSpecificVerse === 'function') {
        window.setSheikhQuizSpecificVerse(sId, aId || 1);
      } else if (typeof window.onMurajaaSurahChanged === 'function') {
        window.onMurajaaSurahChanged(sId);
      } else if (typeof window.onSheikhQuizSurahChange === 'function') {
        window.onSheikhQuizSurahChange(sId);
      }
    };
    window.QkHub.openSurahSheet('name');
    return;
  }
  if (typeof window.openSurahPickerFor === 'function') {
    window.openSurahPickerFor('quiz');
  }
}
window.openQuizJadeSurahPicker = openQuizJadeSurahPicker;

function selectTarteelSurah(surahId) {
  jumpTarteelToSurahAyah(surahId, 1);
}
window.selectTarteelSurah = selectTarteelSurah;

function openTarteelSurahPicker() {
  if (window.QkHub && typeof window.QkHub.openSurahSheet === 'function') {
    window.__qkSurahActiveId = tarteelState.surah || 1;
    window.__qkSurahOnlyHook = true;
    window.__qkSurahHook = function (sId, aId) {
      jumpTarteelToSurahAyah(sId, aId || 1);
    };
    window.QkHub.openSurahSheet('name');
    return;
  }
  if (typeof window.openSurahPickerFor === 'function') {
    window.openSurahPickerFor('mictest');
  }
}
window.openTarteelSurahPicker = openTarteelSurahPicker;

function syncTarteelQariLabel(qariVal) {
  const q = qariVal
    || (window.state && window.state.qari)
    || localStorage.getItem('quran_qari')
    || (document.getElementById('tarteelQariSelect') && document.getElementById('tarteelQariSelect').value)
    || 'Alafasy_128kbps';

  const hiddenSel = document.getElementById('tarteelQariSelect');
  if (hiddenSel) {
    if (!Array.from(hiddenSel.options).some(o => o.value === q)) {
      const opt = document.createElement('option');
      opt.value = q;
      opt.textContent = q;
      hiddenSel.appendChild(opt);
    }
    hiddenSel.value = q;
  }

  const SHORT_NAMES = {
    'Alafasy_128kbps': 'Alafasy',
    'Husary_128kbps': 'Al-Hussary',
    'Minshawy_Murattal_128kbps': 'Al-Minshawy',
    'Abdul_Basit_Murattal_192kbps': 'Abdul Basit',
    'MaherAlMuaiqly128kbps': 'Al-Muaiqly',
    'Abdurrahmaan_As-Sudais_192kbps': 'As-Sudais',
    'Saood_ash-Shuraym_128kbps': 'Ash-Shuraym',
    'Ghamadi_40kbps': 'Al-Ghamdi'
  };
  let shortLbl = SHORT_NAMES[q];
  if (!shortLbl) {
    const refSel = document.getElementById('mushafToolbarQariSelect') || document.getElementById('qariSelect');
    if (refSel && refSel.options) {
      const found = Array.from(refSel.options).find(o => o.value === q);
      if (found) {
        const m = found.textContent.match(/\(([^)]+)\)/);
        shortLbl = m ? m[1] : found.textContent.replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF]+\s*/u, '').trim();
      }
    }
  }
  const lblEl = document.getElementById('tarteelQariTriggerLabel');
  if (lblEl) {
    lblEl.textContent = shortLbl || q.split('_')[0];
  }
}
window.syncTarteelQariLabel = syncTarteelQariLabel;

function openTarteelQariPicker() {
  if (window.CornerPlayer && typeof window.CornerPlayer.openReciters === 'function') {
    window.CornerPlayer.openReciters();
  }
}
window.openTarteelQariPicker = openTarteelQariPicker;

function openTarteelStarSheet() {
  if (window.QkHub && typeof window.QkHub.openMemory === 'function') {
    window.QkHub.openMemory('tarteel');
    return;
  }
  if (typeof window.toggleCurrentSectionStar === 'function') {
    window.toggleCurrentSectionStar('Tarteel');
  }
}
window.openTarteelStarSheet = openTarteelStarSheet;
