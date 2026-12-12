interface KeyPos {
  row: number;
  col: number;
  x: number;
  hand: 0 | 1;
}

const ROW_X_OFFSET = [0, 0.5, 0.75, 1.25] as const;
const KEY_ROWS_PRIMARY = ["1234567890-=", "qwertyuiop[]", "asdfghjkl;'", "zxcvbnm,./"] as const;
const KEY_ROWS_SHIFTED = ["!@#$%^&*()_+", "qwertyuiop{}", 'asdfghjkl:"', "zxcvbnm<>?"] as const;

const KEY_MAP = new Map<string, KeyPos>();
for (let row = 0; row < 4; row++) {
  const p = KEY_ROWS_PRIMARY[row];
  const sh = KEY_ROWS_SHIFTED[row];
  for (let col = 0; col < p.length; col++) {
    const pos: KeyPos = { row, col, x: col + ROW_X_OFFSET[row], hand: col <= 4 ? 0 : 1 };
    KEY_MAP.set(p[col], pos);
    if (sh[col] !== p[col]) KEY_MAP.set(sh[col], pos);
  }
}

const ALT_LAYOUT_ROWS = [
  "qwertzuiop", "poiuytrewq", "azertyuiop", "poiuytreza", "aoeuidhtns",
  "snthdiueoa", "arstgmneio", "oienmgtsra", "arstneio", "oientsra",
] as const;

const WORD_SAFE_4_RUNS = new Set(["erty", "trew", "wert"]);
const EXPRESSIVE_REPEATS =
  /^(?:(?:ha|he|hi|ho|la|na|lo|no|yo|go|bo|do|ko|mo|pa|ma|da|ba|ga|ta|wa|ya|oh|ah|eh|uh|hm|wo)+[aehioklmnoy]?|woohoo|boohoo|yipee|yippee|bananas?|bonobos?|alfalfa|murmurs?|tartars?|couscous|beriberi|cancan|tomtom|pawpaw|bulbul)$/;

const BIGRAM_TABLE: readonly string[] = [
  "25665264715879361889555365",
  "72008001600710700731700050",
  "70208008606600800615602052",
  "62148011700422700650633042",
  "74676542613878462987465663",
  "60007500700600700624600040",
  "60017047700523700722620040",
  "80009201800232820514700040",
  "64766451224779750788233225",
  "50005000500000600010600000",
  "60007002722404620431510040",
  "83258411804841840256731071",
  "85008100800262760242700060",
  "71688371705216820277621052",
  "44564652514788770876874352",
  "70028006700712860845600050",
  "10000000300200000000700000",
  "83568453815666840777742072",
  "72508218706554764278753053",
  "72409029800412820766745072",
  "54655351503777360886220233",
  "70008000700200600100400030",
  "80018007802304700532100030",
  "40205000500100440005400040",
  "62436111402544740564420002",
  "60227003600100600000620044",
];

function bigramScore(a: string, b: string): number {
  const i = a.charCodeAt(0) - 97;
  const j = b.charCodeAt(0) - 97;
  return i < 0 || i > 25 || j < 0 || j > 25 ? 0 : BIGRAM_TABLE[i].charCodeAt(j) - 48;
}

const VOWELS = new Set(["a", "e", "i", "o", "u", "y"]);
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
const SAFE_TECH_OR_NUM_RE =
  /^(?:#[a-z0-9]{1,20}|[a-z]{1,2}[+#]{1,2}|\d{1,4}%|\d{1,2}\/\d{1,2}|v\d+(?:\.\d+){0,2}|\d{1,4}[pkds]|\d{1,3}fps|\d{1,2}-?bit|[a-z]{2,10}\.[a-z]{2,3}|[a-z]{2,4}\/[a-z]{2,4})$/;

function analyzeRepeats(s: string) {
  const chars = [...s];
  const counts = new Map<string, number>();
  let maxFreq = 0, maxRun = 1, curRun = 1, doubleRuns = 0, tripleRuns = 0;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const n = (counts.get(ch) ?? 0) + 1;
    counts.set(ch, n);
    if (n > maxFreq) maxFreq = n;
    if (i > 0 && ch === chars[i - 1]) {
      if (++curRun > maxRun) maxRun = curRun;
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

function computeRowRuns(positions: readonly KeyPos[], chars: readonly string[]) {
  const n = positions.length;
  if (n < 3) return { maxLen: n, maxStr: chars.join(""), coveredCount: 0, coverage: 0 };
  const covered = new Uint8Array(n);
  let maxLen = 1, maxStart = 0, runStart = 0, dir = 0;
  for (let i = 1; i <= n; i++) {
    let continues = false;
    if (i < n && positions[i].row === positions[i - 1].row) {
      const dc = positions[i].col - positions[i - 1].col;
      if ((dc === 1 || dc === -1) && (dir === 0 || dir === dc)) {
        dir = dc;
        continues = true;
      }
    }
    if (!continues) {
      const len = i - runStart;
      if (len >= 3) covered.fill(1, runStart, i);
      if (len > maxLen) { maxLen = len; maxStart = runStart; }
      if (i < n) {
        const dc = positions[i].row === positions[i - 1].row ? positions[i].col - positions[i - 1].col : 0;
        if (dc === 1 || dc === -1) { runStart = i - 1; dir = dc; }
        else { runStart = i; dir = 0; }
      }
    }
  }
  let covCount = 0;
  for (let i = 0; i < n; i++) covCount += covered[i];
  return { maxLen, maxStr: chars.slice(maxStart, maxStart + maxLen).join(""), coveredCount: covCount, coverage: covCount / n };
}

function computeColRuns(positions: readonly KeyPos[]) {
  const n = positions.length;
  if (n < 3) return { coveredCount: 0, coverage: 0 };
  const covered = new Uint8Array(n);
  let runStart = 0, rowDir = 0, xSign = 0;
  for (let i = 1; i <= n; i++) {
    let continues = false;
    if (i < n) {
      const dr = positions[i].row - positions[i - 1].row;
      const dx = positions[i].x - positions[i - 1].x;
      if ((dr === 1 || dr === -1) && Math.abs(dx) <= 1.6) {
        const sign = dx > 0.05 ? 1 : dx < -0.05 ? -1 : 0;
        if (rowDir === 0) { rowDir = dr; xSign = sign; continues = true; }
        else if (dr === rowDir && (sign === 0 || xSign === 0 || sign === xSign)) {
          if (xSign === 0) xSign = sign;
          continues = true;
        }
      }
    }
    if (!continues) {
      if (i - runStart >= 3) covered.fill(1, runStart, i);
      if (i < n) {
        const dr = positions[i].row - positions[i - 1].row;
        const dx = positions[i].x - positions[i - 1].x;
        if ((dr === 1 || dr === -1) && Math.abs(dx) <= 1.6) {
          runStart = i - 1; rowDir = dr; xSign = dx > 0.05 ? 1 : dx < -0.05 ? -1 : 0;
        } else {
          runStart = i; rowDir = 0; xSign = 0;
        }
      }
    }
  }
  let covCount = 0;
  for (let i = 0; i < n; i++) covCount += covered[i];
  return { coveredCount: covCount, coverage: covCount / n };
}

function analyzeKeyboard(s: string) {
  const positions: KeyPos[] = [];
  const chars: string[] = [];
  const rows = new Set<number>();
  let homeRowCount = 0, adjacentPairs = 0, nearPairs2 = 0, handAlternations = 0, rowAlternations = 0, digitAlphaTransitions = 0;
  const leftPos: KeyPos[] = [], leftChars: string[] = [];
  const rightPos: KeyPos[] = [], rightChars: string[] = [];
  const rowStreams: [KeyPos[], string[]][] = [[[], []], [[], []], [[], []], [[], []]];
  let prevIsDigit: boolean | null = null;

  for (const ch of s) {
    const isDigit = ch >= "0" && ch <= "9";
    if (isDigit || (ch >= "a" && ch <= "z")) {
      if (prevIsDigit !== null && prevIsDigit !== isDigit) digitAlphaTransitions++;
      prevIsDigit = isDigit;
    }
    const pos = KEY_MAP.get(ch);
    if (!pos) continue;
    if (positions.length > 0) {
      const prev = positions[positions.length - 1];
      const dr = Math.abs(pos.row - prev.row);
      const dc = Math.abs(pos.col - prev.col);
      if (dr <= 1 && dc <= 1) adjacentPairs++;
      if (dr <= 1 && dc <= 2) nearPairs2++;
      if (pos.hand !== prev.hand) handAlternations++;
      if (pos.row !== prev.row) rowAlternations++;
    }
    positions.push(pos);
    chars.push(ch);
    rows.add(pos.row);
    if (pos.row === 2) homeRowCount++;
    if (pos.hand === 0) { leftPos.push(pos); leftChars.push(ch); }
    else { rightPos.push(pos); rightChars.push(ch); }
    rowStreams[pos.row][0].push(pos);
    rowStreams[pos.row][1].push(ch);
  }

  const n = positions.length;
  const rowRuns = computeRowRuns(positions, chars);
  const colRuns = computeColRuns(positions);
  let handAdj = 0, handPairs = 0;
  for (const stream of [leftPos, rightPos]) {
    for (let i = 1; i < stream.length; i++) {
      handPairs++;
      if (Math.abs(stream[i].row - stream[i - 1].row) <= 1 && Math.abs(stream[i].col - stream[i - 1].col) <= 1) handAdj++;
    }
  }
  const lRow = computeRowRuns(leftPos, leftChars);
  const rRow = computeRowRuns(rightPos, rightChars);
  const perHandCovered = Math.max(lRow.coveredCount, computeColRuns(leftPos).coveredCount) +
    Math.max(rRow.coveredCount, computeColRuns(rightPos).coveredCount);
  let perRowCovered = 0;
  for (const [rPos, rChars] of rowStreams) {
    if (rPos.length >= 3) perRowCovered += computeRowRuns(rPos, rChars).coveredCount;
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
    perHandMaxRunLen: Math.max(lRow.maxLen, rRow.maxLen),
    perHandRunCoverage: n > 0 ? perHandCovered / n : 0,
    perRowRunCoverage: n > 0 ? perRowCovered / n : 0,
    digitAlphaTransitions,
  };
}

function analyzeLinguistics(alpha: string) {
  const n = alpha.length;
  if (n === 0) {
    return {
      alphaLen: 0, avgBigram: 0, zeroCount: 0, zeroRatio: 0, maxZeroStreak: 0,
      lowRatio: 0, low2Ratio: 0, vowelCount: 0, trueVowelCount: 0, maxVowelRun: 0,
      maxConsRun: 0, worstConsClusterAvg: 9, worstConsClusterZeros: 0, hasBadQ: false, hasBadOnset: false,
    };
  }
  let vowelCount = 0, trueVowelCount = 0, curVowel = 0, maxVowelRun = 0;
  let curCons = 0, consStart = 0, maxConsRun = 0, worstConsClusterAvg = 9, worstConsClusterZeros = 0;
  let sumBigram = 0, zeroCount = 0, curZeroStreak = 0, maxZeroStreak = 0, lowCount = 0, low2Count = 0;
  let hasBadQ = false;

  const finalizeCons = (start: number, end: number) => {
    const cLen = end - start;
    if (cLen < 4) return;
    let cSum = 0, cZeros = 0;
    for (let k = start + 1; k < end; k++) {
      const sc = bigramScore(alpha[k - 1], alpha[k]);
      cSum += sc;
      if (sc === 0) cZeros++;
    }
    const cAvg = cSum / (cLen - 1);
    if (cAvg < worstConsClusterAvg) worstConsClusterAvg = cAvg;
    if (cZeros > worstConsClusterZeros) worstConsClusterZeros = cZeros;
  };

  for (let i = 0; i < n; i++) {
    const ch = alpha[i];
    if (VOWELS.has(ch)) {
      if (curCons >= 4) finalizeCons(consStart, i);
      vowelCount++;
      if (ch !== "y") trueVowelCount++;
      if (++curVowel > maxVowelRun) maxVowelRun = curVowel;
      curCons = 0;
    } else {
      if (curCons === 0) consStart = i;
      if (++curCons > maxConsRun) maxConsRun = curCons;
      curVowel = 0;
    }
    if (i > 0) {
      const prev = alpha[i - 1];
      const sc = bigramScore(prev, ch);
      sumBigram += sc;
      if (sc === 0) { zeroCount++; if (++curZeroStreak > maxZeroStreak) maxZeroStreak = curZeroStreak; }
      else curZeroStreak = 0;
      if (sc <= 1) lowCount++;
      if (sc <= 2) low2Count++;
      if (prev === "q" && ch !== "u" && ch !== "i" && ch !== "a" && !(ch === "l" && i === n - 1)) hasBadQ = true;
    }
  }
  if (curCons >= 4) finalizeCons(consStart, n);

  const hasBadOnset =
    n >= 5 && !VOWELS.has(alpha[0]) && !VOWELS.has(alpha[1]) && !VOWELS.has(alpha[2]) &&
    !VALID_ONSET_2.has(alpha.slice(0, 2));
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
  let seqSteps = 0, dir = 0;
  for (let i = 1; i < digits.length; i++) {
    const d = order.indexOf(digits[i]) - order.indexOf(digits[i - 1]);
    if (d === 1 || d === -1) {
      if (dir === 0 || dir === d) { dir = d; seqSteps++; }
      else { seqSteps += 0.5; dir = d; }
    }
  }
  return seqSteps / (digits.length - 1) >= 0.8;
}

function hasPeriodicRepeat(s: string, minP: number, maxP: number): string | null {
  const n = s.length;
  for (let p = minP; p <= maxP; p++) {
    if ((p === 2 && n < 6) || (p >= 3 && n < p + 2)) continue;
    let matches = 0;
    for (let i = p; i < n; i++) if (s[i] === s[i - p]) matches++;
    if (matches / (n - p) >= 0.85) return s.slice(0, p);
  }
  return null;
}

function isShortKeyboardChunk(chunk: string): boolean {
  if (chunk.length < 3) return false;
  const alpha = chunk.replace(/[^a-z]/g, "");
  if (alpha.length < 3) return false;
  const kb = analyzeKeyboard(chunk);
  const ling = analyzeLinguistics(alpha);
  return (
    (kb.maxRowRunLen >= 3 && kb.rowRunCoverage >= 0.75) ||
    (kb.colRunCoverage >= 0.75 && ling.avgBigram <= 4.6) ||
    (alpha.length >= 4 && ling.vowelCount === 0 && (ling.zeroRatio >= 0.25 || kb.adjacentRatio >= 0.6)) ||
    (alpha.length >= 4 && ling.zeroRatio >= 0.4)
  );
}

function isSingleTokenMash(rawToken: string): boolean {
  const token = rawToken.trim();
  if (token.length < 3 || token.includes("ツ") || EMOTICON_RE.test(token)) return false;

  const withoutEmoji = token.replace(EMOJI_STRIP_RE, "");
  if (withoutEmoji.length < 3) return false;
  if (/(.)\1{3,}/u.test(withoutEmoji)) return true;

  if (NON_LATIN_SCRIPT_RE.test(withoutEmoji)) {
    return withoutEmoji.length >= 6 && analyzeRepeats(withoutEmoji).maxFreq / withoutEmoji.length >= 0.75;
  }
  if (/^[\p{P}\p{S}]+$/u.test(withoutEmoji)) return true;
  if (SAFE_TECH_OR_NUM_RE.test(withoutEmoji)) return false;
  if (/^\d+$/.test(withoutEmoji)) {
    return isSequentialDigits(withoutEmoji) || (withoutEmoji.length >= 6 && hasPeriodicRepeat(withoutEmoji, 2, 4) !== null);
  }

  const folded = withoutEmoji.normalize("NFD").replace(/\p{Mn}/gu, "");
  if (folded !== withoutEmoji) return false;

  const len = folded.length;
  const rep = analyzeRepeats(folded);
  if (len >= 6) {
    if (rep.maxFreq / len >= 0.72) return true;
    if (rep.distinct <= 2 && !EXPRESSIVE_REPEATS.test(folded)) {
      if (!/[aeiou]/.test(folded.replace(/[^a-z]/g, "")) || analyzeKeyboard(folded).adjacentRatio >= 0.5) return true;
    }
  }
  if (len >= 8 && rep.distinct <= 3 && !EXPRESSIVE_REPEATS.test(folded)) return true;

  const alpha = folded.replace(/[^a-z]/g, "");
  const nonAlpha = folded.replace(/[a-z]/g, "");
  const kb = analyzeKeyboard(folded);
  const ling = analyzeLinguistics(alpha);

  if (nonAlpha.length > 0) {
    if (/^[a-z]+-[a-z0-9]+$/.test(folded) && alpha.length >= 3) return isSingleTokenMash(alpha);
    if (kb.digitAlphaTransitions >= 3 && (kb.perRowRunCoverage >= 0.75 || kb.adjacentRatio >= 0.5)) return true;
    if (kb.digitAlphaTransitions >= 2 && kb.colRunCoverage >= 0.65) return true;
    if (len >= 4 && kb.colRunCoverage >= 0.75 && ling.avgBigram <= 4.6) return true;

    if (/[;',./\[\]\\\-=!@#$%^&*()_+~`]/.test(nonAlpha) && kb.mappedCount === len) {
      if (
        kb.maxRowRunLen >= 4 || kb.rowRunCoverage >= 0.65 ||
        (kb.adjacentRatio >= 0.6 && ling.avgBigram < 5.0) ||
        (kb.homeRowRatio >= 0.75 && len >= 4) ||
        (alpha.length >= 3 && (isShortKeyboardChunk(alpha) || isSingleTokenMash(alpha))) ||
        (nonAlpha.length >= 3 && /^[\p{P}\p{S}\d]+$/u.test(nonAlpha) && kb.adjacentRatio >= 0.5)
      ) return true;
    }

    if (/^[a-z0-9]+$/.test(folded) && alpha.length >= 3) {
      const order = "1234567890";
      const hasSeqDigits = (folded.match(/\d+/g) ?? []).some((d) => {
        if (d.length < 3) return false;
        for (let i = 1; i < d.length; i++) if (Math.abs(order.indexOf(d[i]) - order.indexOf(d[i - 1])) !== 1) return false;
        return true;
      });
      if (
        (hasSeqDigits && (isShortKeyboardChunk(alpha) || isSingleTokenMash(alpha))) ||
        (kb.rowRunCoverage >= 0.75 && ling.avgBigram < 4.5) ||
        kb.colRunCoverage >= 0.75 ||
        (alpha.length >= 5 && isSingleTokenMash(alpha))
      ) return true;
    }
    return false;
  }

  if (len < 4) return false;
  if (alpha.length >= 5 && ALT_LAYOUT_ROWS.some((row) => row.includes(alpha))) return true;
  if (EXPRESSIVE_REPEATS.test(alpha)) return false;

  if (len >= 6 && rep.distinct <= 3 && kb.adjacentRatio >= 0.7 && (kb.rowsUsed === 1 || ling.avgBigram < 6.4)) return true;
  if (rep.maxRun >= 3 && len >= 6 && (rep.tripleRuns >= 2 || rep.doubleRuns >= 2 || kb.adjacentRatio >= 0.65 || rep.distinct / len <= 0.55 || ling.avgBigram < 4.5)) return true;
  if (rep.doubleRuns >= 3 && (kb.adjacentRatio >= 0.55 || ling.avgBigram < 5.5)) return true;
  if (rep.doubleRuns >= 2 && kb.adjacentRatio >= 0.7 && ling.avgBigram < 5.6) return true;
  if (len >= 9 && rep.distinct <= 4 && kb.adjacentRatio >= 0.7 && ling.avgBigram <= 6.2) return true;

  if (kb.maxRowRunLen >= 4) {
    if (kb.maxRowRunLen >= 5 || !WORD_SAFE_4_RUNS.has(kb.maxRowRunStr) || len <= 5 || ling.avgBigram < 4.2 || kb.rowRunCoverage >= 0.75) return true;
  }
  if (
    (kb.rowRunCoverage >= 0.95 && len >= 6) ||
    (kb.rowRunCoverage >= 0.7 && ling.avgBigram < 4.8) ||
    (kb.rowRunCoverage >= 0.85 && len >= 6 && ling.avgBigram < 5.5) ||
    (kb.rowRunCoverage >= 0.5 && ling.zeroCount >= 1 && ling.avgBigram < 4.8)
  ) return true;
  if (
    (kb.colRunCoverage >= 0.95 && len >= 6) ||
    (kb.colRunCoverage >= 0.75 && ling.avgBigram < 5.0) ||
    (kb.colRunCoverage >= 0.55 && len >= 6 && ling.avgBigram < 3.8)
  ) return true;
  if (len >= 6 && kb.rowsUsed === 2 && kb.rowAltRatio >= 0.65 && kb.perRowRunCoverage >= 0.75) return true;

  if (len >= 5) {
    const unit = hasPeriodicRepeat(alpha, 2, Math.floor(len / 2));
    if (unit !== null) {
      const uKb = analyzeKeyboard(unit);
      const uLing = analyzeLinguistics(unit);
      if (
        isShortKeyboardChunk(unit) || uLing.vowelCount === 0 || uLing.zeroRatio >= 0.25 || uLing.avgBigram < 3.8 ||
        (uKb.rowsUsed === 1 && uLing.avgBigram < 5.8) || (uKb.perHandAdjRatio >= 0.75 && unit.length >= 4 && uLing.avgBigram < 6.0)
      ) return true;
    }
  }

  if (len < 5) return ling.vowelCount === 0 && ling.zeroRatio >= 0.65 && kb.adjacentRatio >= 0.65;

  if (
    (kb.handAltRatio >= 0.65 && kb.perHandRunCoverage >= 0.85 && len >= 6) ||
    (kb.handAltRatio >= 0.55 && kb.perHandRunCoverage >= 0.65 && (ling.avgBigram < 5.0 || ling.zeroCount >= 1 || ling.hasBadQ)) ||
    (kb.handAltRatio >= 0.5 && kb.perHandMaxRunLen >= 4 && kb.perHandAdjRatio >= 0.8 && (ling.zeroCount >= 1 || kb.rowsUsed === 1))
  ) return true;

  if (ling.vowelCount === 0 && (ling.zeroRatio >= 0.2 || ling.lowRatio >= 0.45 || ling.avgBigram < 3.2 || kb.adjacentRatio >= 0.6 || kb.perHandAdjRatio >= 0.75 || kb.rowsUsed === 1)) return true;
  if (len >= 8 && ling.trueVowelCount === 0) return true;
  if (
    (ling.maxVowelRun >= 5 && (kb.rowsUsed === 1 || kb.adjacentRatio >= 0.7 || ling.avgBigram < 5.5)) ||
    (ling.maxVowelRun >= 4 && len >= 7 && (kb.rowsUsed === 1 || kb.adjacentRatio >= 0.75 || ling.avgBigram < 4.5))
  ) return true;

  if (
    ling.hasBadQ || ling.maxZeroStreak >= 2 || ling.zeroCount >= 3 || ling.maxConsRun >= 7 ||
    (ling.zeroCount >= 2 && ling.avgBigram < 4.8) ||
    (len >= 8 && ling.zeroCount >= 2 && ling.avgBigram < 5.1) ||
    (ling.zeroRatio >= 0.4 && ling.avgBigram < 4.2) ||
    (ling.zeroRatio >= 0.3 && ling.avgBigram < 3.4) ||
    (len >= 7 && ling.avgBigram < 3.4 && (ling.zeroCount >= 1 || ling.lowRatio >= 0.35)) ||
    (ling.lowRatio >= 0.6 && ling.avgBigram < 3.0) ||
    (ling.hasBadOnset && ling.avgBigram < 4.3 && (ling.zeroCount >= 2 || ling.zeroRatio >= 0.25 || ling.maxConsRun >= 5)) ||
    (ling.maxConsRun >= 6 && ling.worstConsClusterAvg < 4.0) ||
    (ling.maxConsRun >= 5 && ling.worstConsClusterZeros >= 1 && ling.worstConsClusterAvg < 2.6) ||
    (len >= 7 && ling.maxConsRun >= 4 && ling.worstConsClusterAvg <= 2.0) ||
    (ling.hasBadOnset && bigramScore(alpha[1], alpha[2]) === 0)
  ) return true;

  if (len >= 7 && !VOWELS.has(alpha[len - 1]) && !VOWELS.has(alpha[len - 2]) && !VOWELS.has(alpha[len - 3])) {
    const s1 = bigramScore(alpha[len - 3], alpha[len - 2]);
    const s2 = bigramScore(alpha[len - 2], alpha[len - 1]);
    if ((s1 === 0 || s2 === 0) && (s1 + s2) / 2 < 2.0 && ling.avgBigram < 4.7) return true;
  }

  const doubleLeadingCons = alpha[0] === alpha[1] && !VOWELS.has(alpha[0]) && alpha[0] !== "l";
  if (kb.homeRowRatio >= 0.85 && len >= 5) {
    if (
      ling.zeroCount >= 2 || (ling.zeroCount >= 1 && ling.avgBigram < 5.6) || ling.avgBigram < 4.6 ||
      (len >= 7 && (ling.hasBadOnset || doubleLeadingCons)) ||
      (len >= 7 && ling.avgBigram < 5.4 && (kb.perHandAdjRatio >= 0.7 || rep.distinct / len <= 0.5))
    ) return true;
  }
  if (kb.rowsUsed === 1 && len >= 6) {
    if (
      ling.zeroCount >= 2 || (ling.zeroCount >= 1 && ling.avgBigram < 5.0) || ling.avgBigram < 4.3 ||
      (len >= 10 && rep.distinct / len <= 0.46) ||
      (len >= 7 && kb.adjacentRatio >= 0.75 && (ling.avgBigram < 6.0 || kb.rowRunCoverage >= 0.4)) ||
      (len >= 7 && kb.nearRatio2 >= 0.95 && (ling.maxVowelRun >= 3 || ling.avgBigram < 5.9)) ||
      (len >= 8 && kb.perHandAdjRatio >= 0.75 && ling.avgBigram < 5.2)
    ) return true;
  }
  if ((kb.adjacentRatio >= 0.65 || kb.perHandAdjRatio >= 0.75) && len >= 6) {
    if (
      (ling.zeroCount >= 2 && ling.avgBigram < 5.2) ||
      (ling.zeroRatio >= 0.2 && ling.avgBigram < 4.3) ||
      (ling.lowRatio >= 0.35 && ling.avgBigram < 4.1) ||
      (ling.maxConsRun >= 5 && ling.zeroCount >= 1 && ling.avgBigram < 4.6) ||
      (kb.handAltRatio >= 0.5 && kb.perHandAdjRatio >= 0.8 && len >= 8 && ling.avgBigram < 5.0) ||
      (kb.adjacentRatio >= 0.8 && ling.avgBigram < 5.9 && (ling.zeroCount >= 1 || ling.lowRatio >= 0.2 || doubleLeadingCons || rep.doubleRuns >= 2))
    ) return true;
  }
  if (len >= 8) {
    if (
      (ling.zeroRatio >= 0.22 && ling.avgBigram < 4.5) ||
      (ling.zeroCount >= 1 && ling.lowRatio >= 0.3 && ling.avgBigram < 4.3) ||
      (ling.zeroCount >= 1 && ling.low2Ratio >= 0.42 && ling.avgBigram < 4.4) ||
      (ling.lowRatio >= 0.45 && ling.avgBigram < 3.8) ||
      (ling.low2Ratio >= 0.5 && ling.avgBigram < 4.0)
    ) return true;
  }

  return false;
}

function isTokenWeakMash(token: string): boolean {
  if (isSingleTokenMash(token) || isShortKeyboardChunk(token)) return true;
  if (token.length < 2 || token.length > 7) return false;
  const kb = analyzeKeyboard(token);
  if (/[;',./\[\]]/.test(token) && kb.mappedCount === token.length && kb.adjacentRatio >= 0.5) return true;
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
    if (rep.distinct <= 3 || rep.doubleRuns >= 2 || ling.zeroCount >= 1 || ling.avgBigram < 5.2 || kb.rowRunCoverage >= 0.5) return true;
  }
  return false;
}

export function isStickerSearchKeyboardMash(query: string): boolean {
  const normalized = query.normalize("NFKC").trim().toLowerCase();
  if (!normalized) return false;
  const compact = normalized.replace(/\s+/gu, "");
  if (compact.length < 3) return false;
  const tokens = normalized.split(/\s+/u).filter(Boolean);
  if (tokens.length === 1) return isSingleTokenMash(tokens[0]);

  const singleChars = tokens.filter((t) => [...t].length === 1).length;
  if (tokens.length >= 4 && singleChars / tokens.length >= 0.8) return isSingleTokenMash(compact);

  let hard = 0, weak = 0, highAdj = 0;
  for (const tok of tokens) {
    if (isSingleTokenMash(tok)) { hard++; weak++; highAdj++; }
    else if (isTokenWeakMash(tok)) { weak++; highAdj++; }
    else if (tok.length >= 3 && tok.length <= 7) {
      if (analyzeKeyboard(tok).adjacentRatio >= 0.7 && analyzeLinguistics(tok.replace(/[^a-z]/g, "")).avgBigram < 6.0) highAdj++;
    }
  }
  return (
    weak === tokens.length ||
    (hard >= 1 && (highAdj === tokens.length || weak / tokens.length >= 0.65)) ||
    (weak >= 1 && tokens.every((t) => t.length <= 2 || isTokenWeakMash(t)) && isSingleTokenMash(compact))
  );
}
