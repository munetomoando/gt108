// 第14週（105〜108）の記入例の表と、鉄則カードの表を確かめる
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Catalog, Step } from '../../src/content/types';
import { dominantStrategy, pureNash } from '../../src/game/matrix';

const step = (id: string): Step => JSON.parse(readFileSync(`content/steps/${id}.json`, 'utf8'));

describe('第14週の数値', () => {
  it('105・106：イルミネーションの表は、両店とも「出さない」が支配戦略で、均衡は（4, 4）', () => {
    for (const id of ['105', '106']) {
      const m = step(id).result.matrix!;
      expect(dominantStrategy(m, 0)).toBe(1);
      expect(dominantStrategy(m, 1)).toBe(1);
      expect(pureNash(m)).toEqual([[1, 1]]);
      expect(m.cells[1][1]).toEqual([4, 4]);
      expect(m.cells[0][0][0]).toBeGreaterThan(m.cells[1][1][0]);
    }
    expect(step('106').result.mark).toEqual([[1, 1]]);
  });
  it('108：鉄則カードの表は weeks.json の第1〜13週の文と同じ', () => {
    const cat: Catalog = JSON.parse(readFileSync('content/weeks.json', 'utf8'));
    const t = step('108').result.text;
    for (const w of cat.weeks.filter((w) => w.id <= 13)) expect(t).toContain(`| ${w.id} | ${w.title} | ${w.card} |`);
  });
});
