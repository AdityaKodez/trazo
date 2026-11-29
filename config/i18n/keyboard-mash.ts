/**
 * Keyboard mash detector for Trazo sticker search empty states.
 *
 * Combines:
 *  1. Structural rules (key holds, pure punctuation/symbols, digit runs, non-QWERTY layouts)
 *  2. Physical 4-row QWERTY geometry (row runs, slanted column sweeps, adjacency, home-row focus)
 *  3. Left/right hand & per-row stream decomposition (catches two-hand alternating & two-row sweeps)
 *  4. Compact 26×26 multilingual Latin bigram & phonotactic plausibility model (protects real words & typos)
 */

interface KeyPos {
  row: number;
  col: number;
  x: number; // physical staggered x-coordinate in key-widths
  hand: 0 | 1; // 0 = left, 1 = right
}

const ROW_X_OFFSET = [0, 0.5, 0.75, 1.25] as const;

const KEY_ROWS_PRIMARY = [
  "1234567890-=",
  "qwertyuiop[]",
  "asdfghjkl;'",
  "zxcvbnm,./",
] as const;

const KEY_ROWS_SHIFTED = [
  "!@#$%^&*()_+",
  "qwertyuiop{}",
  'asdfghjkl:"',
  "zxcvbnm<>?",
] as const;

const KEY_MAP = new Map<string, KeyPos>();
for (let row = 0; row < KEY_ROWS_PRIMARY.length; row++) {
  const primary = KEY_ROWS_PRIMARY[row];
  const shifted = KEY_ROWS_SHIFTED[row];
  for (let col = 0; col < primary.length; col++) {
    const pos: KeyPos = {
      row,
      col,
      x: col + ROW_X_OFFSET[row],
      hand: col <= 4 ? 0 : 1,
    };
    KEY_MAP.set(primary[col], pos);
    if (shifted[col] !== primary[col]) {
      KEY_MAP.set(shifted[col], pos);
    }
  }
}

const ALT_LAYOUT_ROWS = [
  "qwertzuiop",
  "poiuytrewq",
  "azertyuiop",
  "poiuytreza",
  "aoeuidhtns",
  "snthdiueoa",
  "arstgmneio",
  "oienmgtsra",
  "arstneio",
  "oientsra",
] as const;

// 4-char QWERTY runs that actually occur inside common English words ("liberty", "property", "strew")
const WORD_SAFE_4_RUNS = new Set(["erty", "trew", "wert"]);

// Expressive / real words made of repeated short syllables
const EXPRESSIVE_REPEATS =
  /^(?:(?:ha|he|hi|ho|la|na|lo|no|yo|go|bo|do|ko|mo|pa|ma|da|ba|ga|ta|wa|ya|oh|ah|eh|uh|hm|wo)+[aehioklmnoy]?|woohoo|boohoo|yipee|yippee|bananas?|bonobos?|alfalfa|murmurs?|tartars?|couscous|beriberi|cancan|tomtom|pawpaw|bulbul)$/;

/**
 * Compact 26×26 letter-pair plausibility matrix (0..9 per pair).
 * Row = first letter ('a'..'z'), Column = second letter ('a'..'z').
 * Derived from standard English bigram log-frequencies with mild smoothing for
 * common European Latin (DE/FR/ES/PT/IT/PL/CZ/NL/SV/TR/CY), Romaji, Pinyin,
 * and common compound-word seams.
 *
 * 0 = virtually impossible in real words
 * 1 = ultra-rare
 * 2-3 = uncommon / compound seam
 * 4-6 = moderate
 * 7-9 = frequent
 */
const BIGRAM_TABLE: readonly string[] = [
  // abcdefghijklmnopqrstuvwxyz
  /* a */ "25665264715879361889555365",
  /* b */ "72008001600710700731700050",
  /* c */ "70208008606600800615602052",
  /* d */ "62148011700422700650633042",
  /* e */ "74676542613878462987465663",
  /* f */ "60007500700600700624600040",
  /* g */ "60017047700523700722620040",
  /* h */ "80009201800232820514700040",
  /* i */ "64766451224779750788233225",
  /* j */ "50005000500000600010600000",
  /* k */ "60007002722404620431510040",
  /* l */ "83258411804841840256731071",
  /* m */ "85008100800262760242700060",
  /* n */ "71688371705216820277621052",
  /* o */ "44564652514788770876874352",
  /* p */ "70028006700712860845600050",
  /* q */ "10000000300200000000700000",
  /* r */ "83568453815666840777742072",
  /* s */ "72508218706554764278753053",
  /* t */ "72409029800412820766745072",
  /* u */ "54655351503777360886220233",
  /* v */ "70008000700200600100400030",
  /* w */ "80018007802304700532100030",
  /* x */ "40205000500100440005400040",
  /* y */ "62436111402544740564420002",
  /* z */ "60227003600100600000620044",
];

function bigramScore(a: string, b: string): number {
  const i = a.charCodeAt(0) - 97;
  const j = b.charCodeAt(0) - 97;
  if (i < 0 || i > 25 || j < 0 || j > 25) return 0;
  return BIGRAM_TABLE[i].charCodeAt(j) - 48;
}

const VOWELS = new Set(["a", "e", "i", "o", "u", "y"]);

// Valid 2-letter consonant word onsets in English / European / Romaji / Pinyin
const VALID_ONSET_2 = new Set([
  "bl", "br", "ch", "cl", "cr", "cw", "cz", "dr", "dw", "dz", "fl", "fr", "gh",
  "gl", "gn", "gr", "gw", "kh", "kl", "kn", "kr", "ks", "kw", "mc", "mn", "pf",
  "ph", "pl", "pn", "pr", "ps", "pt", "rh", "rz", "sc", "sh", "sk", "sl", "sm",
  "sn", "sp", "sq", "st", "sv", "sw", "sz", "th", "tr", "ts", "tw", "vl", "vr",
  "wh", "wr", "zh", "zw",
]);

const EMOTICON_RE =
  /^(?:[:;=8x][\-o*^']?[)(dp3/\[\]{}|\\<>@*]+|[)(dp\[\]{}|<>]+[\-o*^']?[:;=8]|<\/?3+|[(\[]?[\^><;tToOuUxX\-_=*][_.o\-~wWvV][\^><;tToOuUxX\-_=*][)\]]?)$/i;

const NON_LATIN_SCRIPT_RE =
  /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}\p{sc=Cyrillic}\p{sc=Arabic}\p{sc=Greek}\p{sc=Hebrew}\p{sc=Thai}\p{sc=Devanagari}]/u;

const EMOJI_STRIP_RE = /[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D]/gu;

// Recognizable non-mash tech/code/numeric formats
const SAFE_TECH_OR_NUM_RE =
  /^(?:#[a-z0-9]{1,20}|[a-z]{1,2}[+#]{1,2}|\d{1,4}%|\d{1,2}\/\d{1,2}|v\d+(?:\.\d+){0,2}|\d{1,4}[pkds]|\d{1,3}fps|\d{1,2}-?bit|[a-z]{2,10}\.[a-z]{2,3}|[a-z]{2,4}\/[a-z]{2,4})$/;

function isEmoticonOrKaomoji(compact: string): boolean {
  if (compact.includes("ツ")) return true;
  return EMOTICON_RE.test(compact);
}

interface RepeatStats {
  distinct: number;
  maxFreq: number;
  maxRun: number;
  doubleRuns: number;
  tripleRuns: number;
}

function analyzeRepeats(s: string): RepeatStats {
  const chars = [...s];
  const counts = new Map<string, number>();
  let maxFreq = 0;
  let maxRun = 1;
  let curRun = 1;
  let doubleRuns = 0;
  let tripleRuns = 0;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const n = (counts.get(ch) ?? 0) + 1;
    counts.set(ch, n);
    if (n > maxFreq) maxFreq = n;

    if (i > 0 && ch === chars[i - 1]) {
      curRun++;
      if (curRun > maxRun) maxRun = curRun;
    } else if (i > 0) {
      if (curRun >= 2) doubleRuns++;
      if (curRun >= 3) tripleRuns++;
      curRun = 1;
    }
  }
  if (curRun >= 2) doubleRuns++;
  if (curRun >= 3) tripleRuns++;

  return { distinct: counts.size, maxFreq, maxRun, doubleRuns, tripleRuns };
}

interface KeyboardMetrics {
  mappedCount: number;
  rowsUsed: number;
  homeRowRatio: number;
  adjacentRatio: number;
  nearRatio2: number;
  perHandAdjRatio: number;
  handAltRatio: number;
  rowAltRatio: number;
  maxRowRunLen: number;
  maxRowRunStr: string;
  rowRunCoverage: number;
  colRunCoverage: number;
  perHandMaxRunLen: number;
  perHandRunCoverage: number;
  perRowRunCoverage: number;
  digitAlphaTransitions: number;
}

function computeRowRuns(positions: readonly KeyPos[], chars: readonly string[]): {
  maxLen: number;
  maxStr: string;
  coveredCount: number;
  coverage: number;
} {
  const n = positions.length;
  if (n < 3) return { maxLen: n, maxStr: chars.join(""), coveredCount: 0, coverage: 0 };

  const covered = new Uint8Array(n);
  let maxLen = 1;
  let maxStart = 0;

  let runStart = 0;
  let dir = 0;
  for (let i = 1; i <= n; i++) {
    let continues = false;
    if (i < n) {
      const prev = positions[i - 1];
      const cur = positions[i];
      if (cur.row === prev.row) {
        const dc = cur.col - prev.col;
        if (dc === 1 || dc === -1) {
          if (dir === 0 || dir === dc) {
            dir = dc;
            continues = true;
          }
        }
      }
    }
    if (!continues) {
      const len = i - runStart;
      if (len >= 3) {
        for (let k = runStart; k < i; k++) covered[k] = 1;
      }
      if (len > maxLen) {
        maxLen = len;
        maxStart = runStart;
      }
      if (i < n) {
        const prev = positions[i - 1];
        const cur = positions[i];
        const dc = cur.row === prev.row ? cur.col - prev.col : 0;
        if (dc === 1 || dc === -1) {
          runStart = i - 1;
          dir = dc;
        } else {
          runStart = i;
          dir = 0;
        }
      }
    }
  }

  let covCount = 0;
  for (let i = 0; i < n; i++) covCount += covered[i];
  return {
    maxLen,
    maxStr: chars.slice(maxStart, maxStart + maxLen).join(""),
    coveredCount: covCount,
    coverage: covCount / n,
  };
}

/**
 * Physical vertical/slanted column sweeps across 3+ adjacent rows.
 * Uses staggered physical x-coordinates so straight columns ("qaz", "wsx", "edc")
 * and right-hand slanted columns ("plm", "okn", "ijb") maintain consistent x-lean,
 * while real-word zigzags ("wax", "esc") flip lean direction and are excluded.
 */
function computeColRuns(positions: readonly KeyPos[]): {
  coveredCount: number;
  coverage: number;
} {
  const n = positions.length;
  if (n < 3) return { coveredCount: 0, coverage: 0 };

  const covered = new Uint8Array(n);
  let runStart = 0;
  let rowDir = 0;
  let xSign = 0;

  for (let i = 1; i <= n; i++) {
    let continues = false;
    if (i < n) {
      const prev = positions[i - 1];
      const cur = positions[i];
      const dr = cur.row - prev.row;
      const dx = cur.x - prev.x;
      if ((dr === 1 || dr === -1) && Math.abs(dx) <= 1.6) {
        const sign = dx > 0.05 ? 1 : dx < -0.05 ? -1 : 0;
        if (rowDir === 0) {
          rowDir = dr;
          xSign = sign;
          continues = true;
        } else if (dr === rowDir) {
          if (sign === 0 || xSign === 0 || sign === xSign) {
            if (xSign === 0) xSign = sign;
            continues = true;
          }
        }
      }
    }
    if (!continues) {
      const len = i - runStart;
      if (len >= 3) {
        for (let k = runStart; k < i; k++) covered[k] = 1;
      }
      if (i < n) {
        const prev = positions[i - 1];
        const cur = positions[i];
        const dr = cur.row - prev.row;
        const dx = cur.x - prev.x;
        if ((dr === 1 || dr === -1) && Math.abs(dx) <= 1.6) {
          runStart = i - 1;
          rowDir = dr;
          xSign = dx > 0.05 ? 1 : dx < -0.05 ? -1 : 0;
        } else {
          runStart = i;
          rowDir = 0;
          xSign = 0;
        }
      }
    }
  }

  let covCount = 0;
  for (let i = 0; i < n; i++) covCount += covered[i];
  return { coveredCount: covCount, coverage: covCount / n };
}

function analyzeKeyboard(s: string): KeyboardMetrics {
  const positions: KeyPos[] = [];
  const chars: string[] = [];
  const rows = new Set<number>();
  let homeRowCount = 0;
  let adjacentPairs = 0;
  let nearPairs2 = 0;
  let handAlternations = 0;
  let rowAlternations = 0;
  let digitAlphaTransitions = 0;

  const leftPos: KeyPos[] = [];
  const leftChars: string[] = [];
  const rightPos: KeyPos[] = [];
  const rightChars: string[] = [];

  const rowStreams: [KeyPos[], string[]][] = [
    [[], []],
    [[], []],
    [[], []],
    [[], []],
  ];

  let prevIsDigit: boolean | null = null;

  for (const ch of s) {
    const isDigit = ch >= "0" && ch <= "9";
    const isLetter = ch >= "a" && ch <= "z";
    if (isDigit || isLetter) {
      if (prevIsDigit !== null && prevIsDigit !== isDigit) {
        digitAlphaTransitions++;
      }
      prevIsDigit = isDigit;
    }

    const pos = KEY_MAP.get(ch);
    if (!pos) continue;

    if (positions.length > 0) {
      const prev = positions[positions.length - 1];
      const dr = Math.abs(pos.row - prev.row);
      const dc = Math.abs(pos.col - prev.col);
      if (dr <= 1 && dc <= 1) {
        adjacentPairs++;
      }
      if (dr <= 1 && dc <= 2) {
        nearPairs2++;
      }
      if (pos.hand !== prev.hand) {
        handAlternations++;
      }
      if (pos.row !== prev.row) {
        rowAlternations++;
      }
    }

    positions.push(pos);
    chars.push(ch);
    rows.add(pos.row);
    if (pos.row === 2) homeRowCount++;

    if (pos.hand === 0) {
      leftPos.push(pos);
      leftChars.push(ch);
    } else {
      rightPos.push(pos);
      rightChars.push(ch);
    }

    rowStreams[pos.row][0].push(pos);
    rowStreams[pos.row][1].push(ch);
  }

  const n = positions.length;
  const rowRuns = computeRowRuns(positions, chars);
  const colRuns = computeColRuns(positions);

  // Per-hand adjacency & per-hand runs (exposes two-hand alternating mashes like "alskdjfhg", "woeiruty", "asodifj")
  let handAdj = 0;
  let handPairs = 0;
  for (const stream of [leftPos, rightPos]) {
    for (let i = 1; i < stream.length; i++) {
      handPairs++;
      if (
        Math.abs(stream[i].row - stream[i - 1].row) <= 1 &&
        Math.abs(stream[i].col - stream[i - 1].col) <= 1
      ) {
        handAdj++;
      }
    }
  }

  const leftRowRun = computeRowRuns(leftPos, leftChars);
  const leftColRun = computeColRuns(leftPos);
  const rightRowRun = computeRowRuns(rightPos, rightChars);
  const rightColRun = computeColRuns(rightPos);
  const perHandCovered =
    Math.max(leftRowRun.coveredCount, leftColRun.coveredCount) +
    Math.max(rightRowRun.coveredCount, rightColRun.coveredCount);
  const perHandMaxRunLen = Math.max(leftRowRun.maxLen, rightRowRun.maxLen);

  // Per-row runs (exposes two-row interleaved sweeps like "plokijuhyg", "a1s2d3f4", "1q2w3e4r")
  let perRowCovered = 0;
  for (const [rPos, rChars] of rowStreams) {
    if (rPos.length >= 3) {
      perRowCovered += computeRowRuns(rPos, rChars).coveredCount;
    }
  }

  return {
    mappedCount: n,
    rowsUsed: rows.size,
    homeRowRatio: n > 0 ? homeRowCount / n : 0,
    adjacentRatio: n > 1 ? adjacentPairs / (n - 1) : 0,
    nearRatio2: n > 1 ? nearPairs2 / (n - 1) : 0,
    perHandAdjRatio: handPairs > 0 ? handAdj / handPairs : 0,
    handAltRatio: n > 1 ? handAlternations / (n - 1) : 0,
    rowAltRatio: n > 1 ? rowAlternations / (n - 1) : 0,
    maxRowRunLen: rowRuns.maxLen,
    maxRowRunStr: rowRuns.maxStr,
    rowRunCoverage: rowRuns.coverage,
    colRunCoverage: colRuns.coverage,
    perHandMaxRunLen,
    perHandRunCoverage: n > 0 ? perHandCovered / n : 0,
    perRowRunCoverage: n > 0 ? perRowCovered / n : 0,
    digitAlphaTransitions,
  };
}

interface LinguisticMetrics {
  alphaLen: number;
  avgBigram: number;
  zeroCount: number;
  zeroRatio: number;
  maxZeroStreak: number;
  lowRatio: number;
  low2Ratio: number;
  vowelCount: number;
  trueVowelCount: number;
  maxVowelRun: number;
  maxConsRun: number;
  worstConsClusterAvg: number;
  worstConsClusterZeros: number;
  hasBadQ: boolean;
  hasBadOnset: boolean;
}

function analyzeLinguistics(alpha: string): LinguisticMetrics {
  const n = alpha.length;
  if (n === 0) {
    return {
      alphaLen: 0,
      avgBigram: 0,
      zeroCount: 0,
      zeroRatio: 0,
      maxZeroStreak: 0,
      lowRatio: 0,
      low2Ratio: 0,
      vowelCount: 0,
      trueVowelCount: 0,
      maxVowelRun: 0,
      maxConsRun: 0,
      worstConsClusterAvg: 9,
      worstConsClusterZeros: 0,
      hasBadQ: false,
      hasBadOnset: false,
    };
  }

  let vowelCount = 0;
  let trueVowelCount = 0;
  let curVowel = 0;
  let maxVowelRun = 0;
  let curCons = 0;
  let consStart = 0;
  let maxConsRun = 0;
  let worstConsClusterAvg = 9;
  let worstConsClusterZeros = 0;
  let sumBigram = 0;
  let zeroCount = 0;
  let curZeroStreak = 0;
  let maxZeroStreak = 0;
  let lowCount = 0;
  let low2Count = 0;
  let hasBadQ = false;

  const finalizeConsCluster = (start: number, end: number) => {
    const cLen = end - start;
    if (cLen < 4) return;
    let cSum = 0;
    let cZeros = 0;
    for (let k = start + 1; k < end; k++) {
      const sc = bigramScore(alpha[k - 1], alpha[k]);
      cSum += sc;
      if (sc === 0) cZeros++;
    }
    const cAvg = cSum / (cLen - 1);
    if (cAvg < worstConsClusterAvg) {
      worstConsClusterAvg = cAvg;
    }
    if (cZeros > worstConsClusterZeros) {
      worstConsClusterZeros = cZeros;
    }
  };

  for (let i = 0; i < n; i++) {
    const ch = alpha[i];
    if (VOWELS.has(ch)) {
      if (curCons >= 4) finalizeConsCluster(consStart, i);
      vowelCount++;
      if (ch !== "y") trueVowelCount++;
      curVowel++;
      if (curVowel > maxVowelRun) maxVowelRun = curVowel;
      curCons = 0;
    } else {
      if (curCons === 0) consStart = i;
      curCons++;
      if (curCons > maxConsRun) maxConsRun = curCons;
      curVowel = 0;
    }

    if (i > 0) {
      const prev = alpha[i - 1];
      const sc = bigramScore(prev, ch);
      sumBigram += sc;
      if (sc === 0) {
        zeroCount++;
        curZeroStreak++;
        if (curZeroStreak > maxZeroStreak) maxZeroStreak = curZeroStreak;
      } else {
        curZeroStreak = 0;
      }
      if (sc <= 1) lowCount++;
      if (sc <= 2) low2Count++;
      // Real words allow qu, qi (Pinyin), qa (Qatar), and trailing/suffix ql (sql, graphql)
      if (prev === "q" && ch !== "u" && ch !== "i" && ch !== "a" && !(ch === "l" && i === n - 1)) {
        hasBadQ = true;
      }
    }
  }
  if (curCons >= 4) finalizeConsCluster(consStart, n);

  // Check if word starts with 3+ consonants whose leading 2-letter cluster isn't a valid onset
  let hasBadOnset = false;
  if (n >= 5 && !VOWELS.has(alpha[0]) && !VOWELS.has(alpha[1]) && !VOWELS.has(alpha[2])) {
    if (!VALID_ONSET_2.has(alpha.slice(0, 2))) {
      hasBadOnset = true;
    }
  }

  const pairs = Math.max(1, n - 1);
  return {
    alphaLen: n,
    avgBigram: n > 1 ? sumBigram / pairs : 5,
    zeroCount,
    zeroRatio: n > 1 ? zeroCount / pairs : 0,
    maxZeroStreak,
    lowRatio: n > 1 ? lowCount / pairs : 0,
    low2Ratio: n > 1 ? low2Count / pairs : 0,
    vowelCount,
    trueVowelCount,
    maxVowelRun,
    maxConsRun,
    worstConsClusterAvg,
    worstConsClusterZeros,
    hasBadQ,
    hasBadOnset,
  };
}

function isSequentialDigits(digits: string): boolean {
  if (digits.length < 5) return false;
  const order = "1234567890";
  let seqSteps = 0;
  let dir = 0;
  for (let i = 1; i < digits.length; i++) {
    const a = order.indexOf(digits[i - 1]);
    const b = order.indexOf(digits[i]);
    const d = b - a;
    if (d === 1 || d === -1) {
      if (dir === 0 || dir === d) {
        dir = d;
        seqSteps++;
      } else {
        seqSteps += 0.5;
        dir = d;
      }
    }
  }
  return seqSteps / (digits.length - 1) >= 0.8;
}

function hasPeriodicRepeat(s: string, minPeriod: number, maxPeriod: number): string | null {
  const n = s.length;
  for (let p = minPeriod; p <= maxPeriod; p++) {
    if (p === 2 && n < 6) continue;
    if (p >= 3 && n < p + 2) continue;
    let matches = 0;
    const total = n - p;
    for (let i = p; i < n; i++) {
      if (s[i] === s[i - p]) matches++;
    }
    if (matches / total >= 0.85) {
      return s.slice(0, p);
    }
  }
  return null;
}

function isAltLayoutWalk(alpha: string): boolean {
  if (alpha.length < 5) return false;
  for (const row of ALT_LAYOUT_ROWS) {
    if (row.includes(alpha)) return true;
  }
  return false;
}

function isShortKeyboardChunk(chunk: string): boolean {
  if (chunk.length < 3) return false;
  const alpha = chunk.replace(/[^a-z]/g, "");
  if (alpha.length < 3) return false;
  const kb = analyzeKeyboard(chunk);
  const ling = analyzeLinguistics(alpha);
  if (kb.maxRowRunLen >= 3 && kb.rowRunCoverage >= 0.75) return true;
  if (kb.colRunCoverage >= 0.75 && ling.avgBigram <= 4.6) return true;
  if (alpha.length >= 4 && ling.vowelCount === 0 && (ling.zeroRatio >= 0.25 || kb.adjacentRatio >= 0.6)) {
    return true;
  }
  if (alpha.length >= 4 && ling.zeroRatio >= 0.4) return true;
  return false;
}

function isSingleTokenMash(rawToken: string): boolean {
  const token = rawToken.trim();
  if (token.length < 3) return false;

  // Emoticons & kaomoji are never mashes
  if (isEmoticonOrKaomoji(token)) return false;

  // Pure emoji queries are not mashes
  const withoutEmoji = token.replace(EMOJI_STRIP_RE, "");
  if (withoutEmoji.length < 3) return false;

  // Key hold: 4+ identical non-emoji characters anywhere (works for Latin, digits, symbols, CJK)
  if (/(.)\1{3,}/u.test(withoutEmoji)) return true;

  // Non-Latin scripts (Chinese, Japanese, Korean, Cyrillic, Arabic, etc.)
  if (NON_LATIN_SCRIPT_RE.test(withoutEmoji)) {
    const stats = analyzeRepeats(withoutEmoji);
    if (withoutEmoji.length >= 6 && stats.maxFreq / withoutEmoji.length >= 0.75) {
      return true;
    }
    return false;
  }

  // Pure punctuation / symbols (length >= 3, excluding emoticons/emoji handled above)
  if (/^[\p{P}\p{S}]+$/u.test(withoutEmoji)) {
    return true;
  }

  // Known safe technical / numeric / hashtag tokens ("#cat", "c++", "100%", "24/7", "v1.0", "1080p", "node.js", "ui/ux")
  if (SAFE_TECH_OR_NUM_RE.test(withoutEmoji)) {
    return false;
  }

  // Pure digits: sequential ("123456", "0987654321") or periodic ("123123123", "12341234")
  if (/^\d+$/.test(withoutEmoji)) {
    if (isSequentialDigits(withoutEmoji)) return true;
    if (withoutEmoji.length >= 6 && hasPeriodicRepeat(withoutEmoji, 2, 4) !== null) return true;
    return false;
  }

  // Fold combining diacritical marks (\p{Mn} only — NOT spacing ASCII ^ or `)
  const folded = withoutEmoji.normalize("NFD").replace(/\p{Mn}/gu, "");
  if (folded !== withoutEmoji) {
    // Accented Latin words (ES/FR/DE/PT/PL/CZ/SV/TR) are real words unless key-hold (caught above)
    return false;
  }

  const len = folded.length;
  const rep = analyzeRepeats(folded);

  // Key hold with slight slip or 2-key slam ("aaaaaaaas", "aaaaabaaaa", "fjfjfjfj", "tytytyty")
  if (len >= 6) {
    if (rep.maxFreq / len >= 0.72) return true;
    if (rep.distinct <= 2 && !EXPRESSIVE_REPEATS.test(folded)) {
      const alphaOnly = folded.replace(/[^a-z]/g, "");
      const hasStrongVowel = /[aeiou]/.test(alphaOnly);
      if (!hasStrongVowel || analyzeKeyboard(folded).adjacentRatio >= 0.5) {
        return true;
      }
    }
  }

  // Tiny-alphabet long mash (8+ chars using <= 3 distinct keys, e.g. "oppipoipioioi", "opoippoppoipopoi")
  if (len >= 8 && rep.distinct <= 3 && !EXPRESSIVE_REPEATS.test(folded)) {
    return true;
  }

  const alpha = folded.replace(/[^a-z]/g, "");
  const nonAlpha = folded.replace(/[a-z]/g, "");
  const kb = analyzeKeyboard(folded);
  const ling = analyzeLinguistics(alpha);

  // ── Mixed digits / punctuation / symbols with letters ──────────────────────
  if (nonAlpha.length > 0) {
    // Allow normal hyphenated words ("lo-fi", "gpt-4", "spider-man", "8-bit") unless alpha part is a mash
    if (/^[a-z]+-[a-z0-9]+$/.test(folded) && alpha.length >= 3) {
      return isSingleTokenMash(alpha);
    }

    // Two-row alternating sweep across digit + letter rows ("a1s2d3f4", "1q2w3e4r", "q1w2e3r4")
    if (kb.digitAlphaTransitions >= 3 && kb.perRowRunCoverage >= 0.75) return true;
    if (kb.digitAlphaTransitions >= 3 && kb.adjacentRatio >= 0.5) return true;
    if (kb.digitAlphaTransitions >= 2 && kb.colRunCoverage >= 0.65) return true;

    // 4-row column sweep starting with digit ("1qaz", "2wsx", "3edc", "4rfv", "5tgb", "6yhn", "7ujm")
    if (len >= 4 && kb.colRunCoverage >= 0.75 && ling.avgBigram <= 4.6) return true;

    // Letters + keyboard-edge punctuation/symbols (";", "'", ",", ".", "/", "[", "]", "!@#$%^&*()", "-=")
    const hasEdgePunctOrSym = /[;',./\[\]\\\-=!@#$%^&*()_+~`]/.test(nonAlpha);
    if (hasEdgePunctOrSym && kb.mappedCount === len) {
      if (kb.maxRowRunLen >= 4) return true;
      if (kb.rowRunCoverage >= 0.65) return true;
      if (kb.adjacentRatio >= 0.6 && ling.avgBigram < 5.0) return true;
      if (kb.homeRowRatio >= 0.75 && len >= 4) return true;
      if (alpha.length >= 3 && (isShortKeyboardChunk(alpha) || isSingleTokenMash(alpha))) return true;
      if (nonAlpha.length >= 3 && /^[\p{P}\p{S}\d]+$/u.test(nonAlpha) && kb.adjacentRatio >= 0.5) {
        return true;
      }
    }

    // Letters + digits ("asdf1234", "123qwe", "qwe123", "zxc123", "234wer", "345ert", "7890uiop", "qaz123", "123qweasd")
    if (/^[a-z0-9]+$/.test(folded) && alpha.length >= 3) {
      const digitChunks = folded.match(/\d+/g) ?? [];
      const hasSeqDigits = digitChunks.some((d) => {
        if (d.length < 3) return false;
        const order = "1234567890";
        for (let i = 1; i < d.length; i++) {
          if (Math.abs(order.indexOf(d[i]) - order.indexOf(d[i - 1])) !== 1) return false;
        }
        return true;
      });
      if (hasSeqDigits && (isShortKeyboardChunk(alpha) || isSingleTokenMash(alpha))) {
        return true;
      }
      if (kb.rowRunCoverage >= 0.75 && ling.avgBigram < 4.5) return true;
      if (kb.colRunCoverage >= 0.75) return true;
      if (alpha.length >= 5 && isSingleTokenMash(alpha)) return true;
    }

    return false;
  }

  // ── Pure alphabetic tokens (`^[a-z]+$`) ────────────────────────────────────
  if (len < 4) return false;

  // Non-QWERTY layout row walks (QWERTZ, AZERTY, Dvorak, Colemak)
  if (isAltLayoutWalk(alpha)) return true;

  // Expressive laughter / known real repeated-syllable words ("hahaha", "lalala", "alfalfa")
  if (EXPRESSIVE_REPEATS.test(alpha)) return false;

  // 0) Triple-character, tiny-alphabet, & excessive multi-double runs on adjacent keyboard clusters
  if (len >= 6 && rep.distinct <= 3 && kb.adjacentRatio >= 0.7 && (kb.rowsUsed === 1 || ling.avgBigram < 6.4)) {
    return true;
  }
  if (rep.maxRun >= 3 && len >= 6) {
    if (
      rep.tripleRuns >= 2 ||
      rep.doubleRuns >= 2 ||
      kb.adjacentRatio >= 0.65 ||
      rep.distinct / len <= 0.55 ||
      ling.avgBigram < 4.5
    ) {
      return true;
    }
  }
  if (rep.doubleRuns >= 3 && (kb.adjacentRatio >= 0.55 || ling.avgBigram < 5.5)) {
    return true;
  }
  if (rep.doubleRuns >= 2 && kb.adjacentRatio >= 0.7 && ling.avgBigram < 5.6) {
    return true;
  }
  if (len >= 9 && rep.distinct <= 4 && kb.adjacentRatio >= 0.7 && ling.avgBigram <= 6.2) {
    return true;
  }

  // 1) Contiguous QWERTY row runs ("qwerty", "asdf", "sdfg", "poiuyt", "lkjhgf", "mnbvcx")
  if (kb.maxRowRunLen >= 4) {
    if (kb.maxRowRunLen >= 5) return true;
    if (!WORD_SAFE_4_RUNS.has(kb.maxRowRunStr)) return true;
    if (len <= 5 || ling.avgBigram < 4.2 || kb.rowRunCoverage >= 0.75) return true;
  }

  // 2) Multi-segment row runs ("qweasd", "asdzxc", "werdfg", "ertsdf", "weroiu", "qweoiu", "iopklm")
  if (kb.rowRunCoverage >= 0.95 && len >= 6) return true;
  if (kb.rowRunCoverage >= 0.7 && ling.avgBigram < 4.8) return true;
  if (kb.rowRunCoverage >= 0.85 && len >= 6 && ling.avgBigram < 5.5) return true;
  if (kb.rowRunCoverage >= 0.5 && ling.zeroCount >= 1 && ling.avgBigram < 4.8) return true;

  // 3) Vertical / slanted column sweeps ("qazwsx", "wsxedcrfv", "plmokn", "okmijn", "ijnuhb")
  if (kb.colRunCoverage >= 0.95 && len >= 6) return true;
  if (kb.colRunCoverage >= 0.75 && ling.avgBigram < 5.0) return true;
  if (kb.colRunCoverage >= 0.55 && len >= 6 && ling.avgBigram < 3.8) return true;

  // 4) Two-row interleaved sweeps ("plokijuhyg")
  if (len >= 6 && kb.rowsUsed === 2 && kb.rowAltRatio >= 0.65 && kb.perRowRunCoverage >= 0.75) {
    return true;
  }

  // 5) Periodic / rhythmic repeated chunks ("asdasd", "sdfsdf", "edcedc", "asodifjasodifj", "iuweyriuweyr")
  if (len >= 5) {
    const unit = hasPeriodicRepeat(alpha, 2, Math.floor(len / 2));
    if (unit !== null) {
      const unitKb = analyzeKeyboard(unit);
      const unitLing = analyzeLinguistics(unit);
      if (
        isShortKeyboardChunk(unit) ||
        unitLing.vowelCount === 0 ||
        unitLing.zeroRatio >= 0.25 ||
        unitLing.avgBigram < 3.8 ||
        (unitKb.rowsUsed === 1 && unitLing.avgBigram < 5.8) ||
        (unitKb.perHandAdjRatio >= 0.75 && unit.length >= 4 && unitLing.avgBigram < 6.0)
      ) {
        return true;
      }
    }
  }

  // Protect 4-letter acronyms/words ("cmyk", "html", "grpc", "lofi", "kpop", "smol", "birb")
  if (len < 5) {
    if (ling.vowelCount === 0 && ling.zeroRatio >= 0.65 && kb.adjacentRatio >= 0.65) {
      return true;
    }
    return false;
  }

  // 6) Two-hand alternating per-hand runs ("alskdjfhg", "qpwoeiruty", "woeiruty", "fjdksla", "zmxncbv", "qpalzm", "asodifj", "wueiryt")
  if (kb.handAltRatio >= 0.65 && kb.perHandRunCoverage >= 0.85 && len >= 6) {
    return true;
  }
  if (
    kb.handAltRatio >= 0.55 &&
    kb.perHandRunCoverage >= 0.65 &&
    (ling.avgBigram < 5.0 || ling.zeroCount >= 1 || ling.hasBadQ)
  ) {
    return true;
  }
  if (
    kb.handAltRatio >= 0.5 &&
    kb.perHandMaxRunLen >= 4 &&
    kb.perHandAdjRatio >= 0.8 &&
    (ling.zeroCount >= 1 || kb.rowsUsed === 1)
  ) {
    return true;
  }

  // 7) Zero-vowel & vowel-run anomalies:
  //    real words like "rhythms"/"lynx"/"crypt" have 'y' and length <= 7;
  //    protect rare vowelless words/typos ("cwtch", "shrmp", "sktch") which have 0 impossible bigrams!
  if (ling.vowelCount === 0) {
    if (ling.zeroRatio >= 0.2 || ling.lowRatio >= 0.45 || ling.avgBigram < 3.2) {
      return true;
    }
    if (kb.adjacentRatio >= 0.6 || kb.perHandAdjRatio >= 0.75 || kb.rowsUsed === 1) {
      return true;
    }
  }
  if (len >= 8 && ling.trueVowelCount === 0) return true;
  if (
    (ling.maxVowelRun >= 5 && (kb.rowsUsed === 1 || kb.adjacentRatio >= 0.7 || ling.avgBigram < 5.5)) ||
    (ling.maxVowelRun >= 4 && len >= 7 && (kb.rowsUsed === 1 || kb.adjacentRatio >= 0.75 || ling.avgBigram < 4.5))
  ) {
    return true;
  }

  // 8) Strong linguistic implausibility (catches random cross-keyboard gibberish anywhere!)
  if (ling.hasBadQ) return true;
  if (ling.maxZeroStreak >= 2) return true;
  if (ling.zeroCount >= 3) return true;
  if (ling.maxConsRun >= 7) return true;
  if (ling.zeroCount >= 2 && ling.avgBigram < 4.8) return true;
  if (len >= 8 && ling.zeroCount >= 2 && ling.avgBigram < 5.1) return true;
  if (ling.zeroRatio >= 0.4 && ling.avgBigram < 4.2) return true;
  if (ling.zeroRatio >= 0.3 && ling.avgBigram < 3.4) return true;
  if (len >= 7 && ling.avgBigram < 3.4 && (ling.zeroCount >= 1 || ling.lowRatio >= 0.35)) return true;
  if (ling.lowRatio >= 0.6 && ling.avgBigram < 3.0) return true;
  if (
    ling.hasBadOnset &&
    ling.avgBigram < 4.3 &&
    (ling.zeroCount >= 2 || ling.zeroRatio >= 0.25 || ling.maxConsRun >= 5)
  ) {
    return true;
  }
  // Unpronounceable consonant clusters (protects real clusters like "watchstrap"/"strengths" and 1-vowel-drop typos like "bckpack"/"snwflake")
  if (ling.maxConsRun >= 6 && ling.worstConsClusterAvg < 4.0) return true;
  if (ling.maxConsRun >= 5 && ling.worstConsClusterZeros >= 1 && ling.worstConsClusterAvg < 2.6) {
    return true;
  }
  if (len >= 7 && ling.maxConsRun >= 4 && ling.worstConsClusterAvg <= 2.0) {
    return true;
  }
  if (ling.hasBadOnset && bigramScore(alpha[1], alpha[2]) === 0) {
    return true;
  }
  // Word-ending impossible consonant cluster (e.g. "...rmhm", "...dkhl", "...zcpt" where final 3 consonants include a 0-bigram and low avg)
  if (
    len >= 7 &&
    !VOWELS.has(alpha[len - 1]) &&
    !VOWELS.has(alpha[len - 2]) &&
    !VOWELS.has(alpha[len - 3])
  ) {
    const s1 = bigramScore(alpha[len - 3], alpha[len - 2]);
    const s2 = bigramScore(alpha[len - 2], alpha[len - 1]);
    if ((s1 === 0 || s2 === 0) && (s1 + s2) / 2 < 2.0 && ling.avgBigram < 4.7) {
      return true;
    }
  }

  // 9) Keyboard-geometry × linguistic-plausibility synergy (catches mixed-vowel mashes while sparing real single-row/left-hand words & typos)
  const strongHomeRow = kb.homeRowRatio >= 0.85;
  const strongSingleRow = kb.rowsUsed === 1;
  const strongProximity = kb.adjacentRatio >= 0.65 || kb.perHandAdjRatio >= 0.75;
  const doubleLeadingConsonant =
    alpha[0] === alpha[1] && !VOWELS.has(alpha[0]) && alpha[0] !== "l";

  if (strongHomeRow && len >= 5) {
    if (ling.zeroCount >= 2 || (ling.zeroCount >= 1 && ling.avgBigram < 5.6) || ling.avgBigram < 4.6) {
      return true;
    }
    if (len >= 7 && (ling.hasBadOnset || doubleLeadingConsonant)) return true;
    if (len >= 7 && ling.avgBigram < 5.4 && (kb.perHandAdjRatio >= 0.7 || rep.distinct / len <= 0.5)) {
      return true;
    }
  }

  if (strongSingleRow && len >= 6) {
    if (ling.zeroCount >= 2 || (ling.zeroCount >= 1 && ling.avgBigram < 5.0) || ling.avgBigram < 4.3) {
      return true;
    }
    if (len >= 10 && rep.distinct / len <= 0.46) return true;
    if (len >= 7 && kb.adjacentRatio >= 0.75 && (ling.avgBigram < 6.0 || kb.rowRunCoverage >= 0.4)) {
      return true;
    }
    if (len >= 7 && kb.nearRatio2 >= 0.95 && (ling.maxVowelRun >= 3 || ling.avgBigram < 5.9)) {
      return true;
    }
    if (len >= 8 && kb.perHandAdjRatio >= 0.75 && ling.avgBigram < 5.2) return true;
  }

  if (strongProximity && len >= 6) {
    if (ling.zeroCount >= 2 && ling.avgBigram < 5.2) return true;
    if (ling.zeroRatio >= 0.2 && ling.avgBigram < 4.3) return true;
    if (ling.lowRatio >= 0.35 && ling.avgBigram < 4.1) return true;
    if (ling.maxConsRun >= 5 && ling.zeroCount >= 1 && ling.avgBigram < 4.6) return true;
    if (kb.handAltRatio >= 0.5 && kb.perHandAdjRatio >= 0.8 && len >= 8 && ling.avgBigram < 5.0) {
      return true;
    }
    if (
      kb.adjacentRatio >= 0.8 &&
      len >= 6 &&
      ling.avgBigram < 5.9 &&
      (ling.zeroCount >= 1 || ling.lowRatio >= 0.2 || doubleLeadingConsonant || rep.doubleRuns >= 2)
    ) {
      return true;
    }
  }

  // 10) Long random gibberish (len >= 8) with sustained rare bigrams
  if (len >= 8) {
    if (ling.zeroRatio >= 0.22 && ling.avgBigram < 4.5) return true;
    if (ling.zeroCount >= 1 && ling.lowRatio >= 0.3 && ling.avgBigram < 4.3) return true;
    if (ling.zeroCount >= 1 && ling.low2Ratio >= 0.42 && ling.avgBigram < 4.4) return true;
    if (ling.lowRatio >= 0.45 && ling.avgBigram < 3.8) return true;
    if (ling.low2Ratio >= 0.5 && ling.avgBigram < 4.0) return true;
  }

  return false;
}

function isTokenWeakMash(token: string): boolean {
  if (isSingleTokenMash(token)) return true;
  if (isShortKeyboardChunk(token)) return true;
  if (token.length >= 2 && token.length <= 7) {
    const kb = analyzeKeyboard(token);
    if (/[;',./\[\]]/.test(token) && kb.mappedCount === token.length && kb.adjacentRatio >= 0.5) {
      return true;
    }
    const alpha = token.replace(/[^a-z]/g, "");
    if (alpha.length >= 3 && kb.rowsUsed === 1 && kb.adjacentRatio >= 0.5) {
      const ling = analyzeLinguistics(alpha);
      if (ling.vowelCount === 0 || ling.zeroCount >= 1 || ling.avgBigram < 3.8) return true;
    }
    if (alpha.length === 4 && kb.homeRowRatio === 1) {
      const ling = analyzeLinguistics(alpha);
      if (ling.zeroCount >= 1 || ling.lowRatio >= 0.3) return true;
    }
    if (alpha.length >= 4 && kb.adjacentRatio >= 0.75) {
      const rep = analyzeRepeats(alpha);
      const ling = analyzeLinguistics(alpha);
      if (
        rep.distinct <= 3 ||
        rep.doubleRuns >= 2 ||
        ling.zeroCount >= 1 ||
        ling.avgBigram < 5.2 ||
        kb.rowRunCoverage >= 0.5
      ) {
        return true;
      }
    }
  }
  return false;
}

export function isStickerSearchKeyboardMash(query: string): boolean {
  const normalized = query.normalize("NFKC").trim().toLowerCase();
  if (!normalized) return false;

  const compact = normalized.replace(/\s+/gu, "");
  if (compact.length < 3) return false;

  const tokens = normalized.split(/\s+/u).filter(Boolean);
  if (tokens.length === 1) {
    return isSingleTokenMash(tokens[0]);
  }

  // Single-character spaced mash ("a s d f g h", "q w e r t y", "z x c v b n")
  const singleCharTokens = tokens.filter((t) => [...t].length === 1).length;
  if (tokens.length >= 4 && singleCharTokens / tokens.length >= 0.8) {
    return isSingleTokenMash(compact);
  }

  // Multi-token spaced mashes ("asdf jkl;", "sadf sdfg", "lkj hgf dsa", "qwe rty uio", "fjdk slaj")
  let hardMashCount = 0;
  let weakMashCount = 0;
  let highAdjNonWordCount = 0;
  for (const tok of tokens) {
    if (isSingleTokenMash(tok)) {
      hardMashCount++;
      weakMashCount++;
      highAdjNonWordCount++;
    } else if (isTokenWeakMash(tok)) {
      weakMashCount++;
      highAdjNonWordCount++;
    } else if (tok.length >= 3 && tok.length <= 7) {
      const kb = analyzeKeyboard(tok);
      const ling = analyzeLinguistics(tok.replace(/[^a-z]/g, ""));
      if (kb.adjacentRatio >= 0.7 && ling.avgBigram < 6.0) {
        highAdjNonWordCount++;
      }
    }
  }

  if (weakMashCount === tokens.length) return true;
  if (hardMashCount >= 1 && highAdjNonWordCount === tokens.length) return true;
  if (hardMashCount >= 1 && weakMashCount / tokens.length >= 0.65) return true;
  if (
    weakMashCount >= 1 &&
    tokens.every((t) => t.length <= 2 || isTokenWeakMash(t)) &&
    isSingleTokenMash(compact)
  ) {
    return true;
  }

  return false;
}
