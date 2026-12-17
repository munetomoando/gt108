import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import Ajv from 'ajv';
// @ts-expect-error 型定義のない .mjs
import { contentProblems } from '../../scripts/content-rules.mjs';

const schema = JSON.parse(readFileSync('schema/step.schema.json', 'utf8'));
const catalog = JSON.parse(readFileSync('content/weeks.json', 'utf8'));
const files = readdirSync('content/steps').filter((f) => f.endsWith('.json')).sort();
const steps = files.map((f) => JSON.parse(readFileSync(`content/steps/${f}`, 'utf8')));

describe('content', () => {
  it('108件の目次', () => {
    expect(catalog.weeks.flatMap((w: { steps: unknown[] }) => w.steps)).toHaveLength(108);
  });
  it('全ステップがスキーマに合う', () => {
    const v = new Ajv({ allErrors: true }).compile(schema);
    for (const s of steps) expect(v(s) ? '' : `${s.id}: ${JSON.stringify(v.errors)}`).toBe('');
  });
  it('内容の決まりに合う（正解1つ・確率の和・用語の先出しなど）', () => {
    expect(contentProblems(steps, catalog)).toEqual([]);
  });
  it('用語の先出しを見つけられる', () => {
    const a = { ...steps[0], id: '901', name: null, reveal: '試しに支配戦略と書く' };
    const b = { ...steps[0], id: '902', name: { term: '支配戦略', en: '', definition: '', example: '' } };
    const problems = contentProblems([a, b], { weeks: [{ id: steps[0].week, steps: [{ id: '901', title: a.title, star: a.star }, { id: '902', title: b.title, star: b.star }] }] });
    expect(problems.some((p: string) => p.includes('ステップ901に先に'))).toBe(true);
  });
});
