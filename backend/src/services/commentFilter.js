import { bannedWords } from '../config/bannedWords.js';

const ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF\u2060\u00AD]/g;

const LOOKALIKES = {
  '@': 'a',
  $: 's',
  0: 'o',
  1: 'i',
  3: 'e',
  4: 'a',
  5: 's',
  7: 't',
  '!': 'i',
};

function collapseRepeated(word) {
  return word.replace(/(.)\1+/g, '$1');
}

function normalizeVariant(baseText, edgeMode) {
  let text = baseText;
  if (edgeMode === 'both') {
    text = text.replace(
      /(^|[^a-z0-9*#!@$])[!@$]+|[!@$]+(?=$|[^a-z0-9*#!@$])/g,
      '$1'
    );
  } else if (edgeMode === 'trailing') {
    text = text.replace(/[!@$]+(?=$|[^a-z0-9*#!@$])/g, '');
  }

  // 2. Replace look-alikes.
  text = text.replace(/[@$013457!]/g, (ch) => LOOKALIKES[ch]);

  // 3. Join runs of single letters separated by spaces, dots, dashes or underscores.
  text = text.replace(
    /(^|[^a-z*#])([a-z*#](?:[ ._-]+[a-z*#])+)(?=$|[^a-z*#])/g,
    (_, prefix, run) => `${prefix}${run.replace(/[ ._-]+/g, '')}`
  );

  return text;
}

function wildcardMatches(token, rawWord) {
  if (token.length !== rawWord.length) {
    return false;
  }
  for (let i = 0; i < token.length; i += 1) {
    const ch = token[i];
    if (ch !== '*' && ch !== '#' && ch !== rawWord[i]) {
      return false;
    }
  }
  return true;
}

function compileGroup(words) {
  const rawSingleWords = [];
  const exactSingleWords = new Set();
  const collapsedSingleWords = new Set();
  const collapsedPhrases = [];

  for (const entry of words) {
    const parts = entry.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      const word = parts[0];
      rawSingleWords.push(word);
      exactSingleWords.add(word);
      const collapsed = collapseRepeated(word);
      // Avoid collapsing "nigger" into "niger" (a valid country name).
      if (collapsed !== 'niger') {
        collapsedSingleWords.add(collapsed);
      }
    } else if (parts.length > 1) {
      collapsedPhrases.push(parts.map(collapseRepeated));
    }
  }

  return { rawSingleWords, exactSingleWords, collapsedSingleWords, collapsedPhrases };
}

const compiledAlways = compileGroup([...bannedWords.core, ...bannedWords.insults]);
const compiledMild = compileGroup(bannedWords.mild);

function matchesGroup(tokens, collapsedTokens, group) {
  for (const token of tokens) {
    if (group.exactSingleWords.has(token)) {
      return true;
    }
    if (token.includes('*') || token.includes('#')) {
      for (const rawWord of group.rawSingleWords) {
        if (wildcardMatches(token, rawWord)) {
          return true;
        }
      }
    }
  }

  for (const collapsed of collapsedTokens) {
    if (group.collapsedSingleWords.has(collapsed)) {
      return true;
    }
  }

  for (const phrase of group.collapsedPhrases) {
    const len = phrase.length;
    if (collapsedTokens.length < len) {
      continue;
    }
    for (let i = 0; i <= collapsedTokens.length - len; i += 1) {
      let allMatch = true;
      for (let j = 0; j < len; j += 1) {
        if (collapsedTokens[i + j] !== phrase[j]) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        return true;
      }
    }
  }

  return false;
}

function matchesAny(normalizedText, mildEnabled) {
  const tokens = normalizedText.split(/[^a-z0-9*#]+/).filter(Boolean);
  const collapsedTokens = tokens.map(collapseRepeated);

  return (
    matchesGroup(tokens, collapsedTokens, compiledAlways) ||
    (mildEnabled && matchesGroup(tokens, collapsedTokens, compiledMild))
  );
}

/**
 * Checks a comment against length and banned-word rules without logging comment text.
 * Returns { ok: true } or { ok: false, reason, message }.
 */
export function checkComment(text, mildEnabled = false) {
  const trimmed = typeof text === 'string' ? text.trim() : '';

  if (trimmed.length === 0) {
    return {
      ok: false,
      reason: 'empty',
      message: 'Write something before posting.',
    };
  }

  if (trimmed.length > 500) {
    return {
      ok: false,
      reason: 'too_long',
      message: 'Comments can be up to 500 characters.',
    };
  }

  // 1. Unicode-normalize (NFKC), lowercase, strip zero-width characters.
  const baseText = trimmed.normalize('NFKC').toLowerCase().replace(ZERO_WIDTH_RE, '');

  const variants = [
    normalizeVariant(baseText, 'none'),
    normalizeVariant(baseText, 'both'),
    normalizeVariant(baseText, 'trailing'),
  ];

  if (variants.some((v) => matchesAny(v, mildEnabled))) {
    return {
      ok: false,
      reason: 'banned_word',
      message: "Your comment contains language that isn't allowed.",
    };
  }

  return { ok: true };
}
