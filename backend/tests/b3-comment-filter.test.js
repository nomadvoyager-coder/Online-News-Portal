import { describe, it, expect } from 'vitest';
import { checkComment } from '../src/services/commentFilter.js';

describe('B3: Comment filter (09-comment-filter.md)', () => {
  it('rejects insults (you are an idiot)', () => {
    const res = checkComment('you are an idiot', false);
    expect(res).toEqual({
      ok: false,
      reason: 'banned_word',
      message: "Your comment contains language that isn't allowed.",
    });
  });

  it('rejects uppercase internet acronym (KYS)', () => {
    const res = checkComment('KYS', false);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('banned_word');
  });

  it('rejects wildcard masking (f*ck this)', () => {
    const res = checkComment('f*ck this', false);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('banned_word');
  });

  it('rejects repeated letters (fuuuuck)', () => {
    const res = checkComment('fuuuuck', false);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('banned_word');
  });

  it('rejects spaced single letters (f u c k)', () => {
    const res = checkComment('f u c k', false);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('banned_word');
  });

  it('rejects zero-width characters inside words', () => {
    const res = checkComment('f\u200Bu\u200Cc\u200Dk', false);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('banned_word');
  });

  it('rejects look-alike digits and symbols (sh1t, b!tch, a$$hole)', () => {
    expect(checkComment('sh1t', false).ok).toBe(false);
    expect(checkComment('b!tch', false).ok).toBe(false);
    expect(checkComment('a$$hole', false).ok).toBe(false);
  });

  it('rejects multi-word harm phrases (go kill yourself)', () => {
    const res = checkComment('go kill yourself', false);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('banned_word');
  });

  it('rejects romanized Hindi/Hinglish abuse (tum bsdk ho)', () => {
    const res = checkComment('tum bsdk ho', false);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('banned_word');
  });

  it('accepts crime and news vocabulary (rape, scam)', () => {
    expect(checkComment('The rape case verdict is delayed', false)).toEqual({ ok: true });
    expect(checkComment('This scam cost investors crores', false)).toEqual({ ok: true });
  });

  it('avoids Scunthorpe false positives (Scunthorpe, classic, Assassin)', () => {
    expect(checkComment('Scunthorpe United won', false)).toEqual({ ok: true });
    expect(checkComment('classic bass guitar', false)).toEqual({ ok: true });
    expect(checkComment("Assassin's Creed is a game", false)).toEqual({ ok: true });
  });

  it('respects MILD_FILTER_ENABLED toggle for mild words (cringe)', () => {
    expect(checkComment('That speech was cringe', false)).toEqual({ ok: true });
    const rejected = checkComment('That speech was cringe', true);
    expect(rejected).toEqual({
      ok: false,
      reason: 'banned_word',
      message: "Your comment contains language that isn't allowed.",
    });
  });

  it('rejects spaces-only comment with reason empty', () => {
    const res = checkComment('    \t\n  ', false);
    expect(res).toEqual({
      ok: false,
      reason: 'empty',
      message: 'Write something before posting.',
    });
  });

  it('rejects comment over 500 characters with reason too_long', () => {
    const res = checkComment('a'.repeat(501), false);
    expect(res).toEqual({
      ok: false,
      reason: 'too_long',
      message: 'Comments can be up to 500 characters.',
    });
    expect(checkComment('a'.repeat(500), false)).toEqual({ ok: true });
  });

  it('does not reject everyday words due to collapsed-letter collisions (as, but, x, Bob, con)', () => {
    expect(checkComment('as far as we know, but Bob had a con and x marks the spot', false)).toEqual({
      ok: true,
    });
  });

  it('accepts news/crime and everyday phrases (sexual assault, funds tied up)', () => {
    expect(checkComment('The report covered sexual assault survivors', false)).toEqual({ ok: true });
    expect(checkComment('The company had its funds tied up in litigation', false)).toEqual({
      ok: true,
    });
  });

  it('rejects banned words with trailing ! or leading @ punctuation (idiot!, fuck!, sh!t!, @idiot)', () => {
    expect(checkComment('you are an idiot!', false).ok).toBe(false);
    expect(checkComment('fuck!', false).ok).toBe(false);
    expect(checkComment('sh!t!', false).ok).toBe(false);
    expect(checkComment('@idiot', false).ok).toBe(false);
  });

  it('allows country name Niger while still blocking nigger variants', () => {
    expect(checkComment('Peace talks in Niger continue this week', false)).toEqual({ ok: true });
    expect(checkComment('nigger', false).ok).toBe(false);
    expect(checkComment('nigg3r', false).ok).toBe(false);
    expect(checkComment('n*gger', false).ok).toBe(false);
  });

  it('rejects leading look-alike combined with trailing punctuation (@sshole!, $hit!, !diot!)', () => {
    expect(checkComment('@sshole!', false).ok).toBe(false);
    expect(checkComment('$hit!', false).ok).toBe(false);
    expect(checkComment('!diot!', false).ok).toBe(false);
  });
});
