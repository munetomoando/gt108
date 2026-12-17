import { beforeEach, describe, expect, it } from 'vitest';
import { _resetForTest, exportJson, getProgress, importJson, markOpened, recordCheck, saveAnswer } from '../../src/store/progress';
import { _resetTallyForTest, getTally, setTally, shares } from '../../src/store/tally';
import { parseNum } from '../../src/game/parse';

beforeEach(() => {
  _resetForTest();
  _resetTallyForTest();
});

describe('progress', () => {
  it('判断の答えが残る', () => {
    saveAnswer('001', 'a', 1);
    saveAnswer('001', 'b', 40);
    expect(getProgress().steps['001'].answers).toEqual({ a: 1, b: 40 });
  });
  it('確認問題は回数を数え、全問正解で完了。完了後は戻らない', () => {
    markOpened('011');
    recordCheck('011', 0, false, 2);
    recordCheck('011', 0, true, 2);
    expect(getProgress().steps['011'].done).toBe(false);
    recordCheck('011', 1, true, 2);
    const s = getProgress().steps['011'];
    expect(s.checks['0']).toEqual({ ok: true, tries: 2 });
    expect(s.done).toBe(true);
    expect(typeof s.doneAt).toBe('string');
    expect(typeof s.seconds).toBe('number');
    recordCheck('011', 0, false, 2);
    expect(getProgress().steps['011'].done).toBe(true);
    expect(getProgress().steps['011'].checks['0'].ok).toBe(true);
  });
  it('壊れた JSON は読み込まず、端末の記録を消さない', () => {
    saveAnswer('001', 'a', 0);
    expect(() => importJson('{oops')).toThrow();
    expect(() => importJson('{"version":2,"steps":{}}')).toThrow(/版/);
    expect(getProgress().steps['001'].answers.a).toBe(0);
  });
  it('書き出しと読み込みで完了が合わさる', () => {
    recordCheck('002', 0, true, 1);
    const text = exportJson();
    _resetForTest();
    saveAnswer('003', 'a', 1);
    importJson(text);
    expect(getProgress().steps['002'].done).toBe(true);
    expect(getProgress().steps['003'].answers.a).toBe(1);
  });
});

describe('tally', () => {
  it('人数を割合にする。0人なら null', () => {
    setTally('001', 'a', [3, 1]);
    expect(getTally('001', 'a')).toEqual([3, 1]);
    expect(shares([3, 1])).toEqual([0.75, 0.25]);
    expect(shares([0, 0])).toBeNull();
    expect(getTally('001', 'zz')).toBeNull();
  });
  it('負の数や小数は0以上の整数に直す', () => {
    setTally('003', 'a', [-2, 2.6]);
    expect(getTally('003', 'a')).toEqual([0, 3]);
  });
});

describe('parseNum', () => {
  it('全角・空白・負の数', () => {
    expect(parseNum('７')).toBe(7);
    expect(parseNum(' -3 ')).toBe(-3);
    expect(parseNum('－３')).toBe(-3);
    expect(parseNum('2.5')).toBe(2.5);
    expect(parseNum('')).toBeNull();
    expect(parseNum('abc')).toBeNull();
  });
});
