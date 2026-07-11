import { describe, expect, it } from 'vitest';
import { audit, confront, createCouncil, replay, sanitizeInput, stitch, summarize } from './council';

describe('ghost ledger council', () => {
  it('creates deterministic resident summaries for a seed', () => {
    expect(summarize(createCouncil(712)).publicPrivateMismatches).toBe(5);
    expect(createCouncil(712).residents[0].room).toBe('台所');
  });

  it('mutates visible names and button words after weird input and replay', () => {
    const hostile = `<img src=x onerror=alert('cult')> 𓂀 {{7*7}}`;
    const first = stitch(createCouncil(712), hostile);
    expect(first.lastWeirdInput).not.toContain('<');
    expect(first.lastWeirdInput).not.toContain('>');
    expect(first.residents.some((r) => r.name.includes('‹img'))).toBe(true);
    const second = replay(first);
    expect(summarize(second).loop).toBe(1);
    expect(summarize(second).buttonWords.join(' ')).toContain('痕跡');
    expect(summarize(second).renamed).toBeGreaterThan(0);
  });

  it('supports repeated log-producing actions without duplicate ids', () => {
    const state = audit(audit(confront(createCouncil(111))));
    const ids = new Set(state.logs.map((log) => log.id));
    expect(ids.size).toBe(state.logs.length);
  });

  it('sanitizes hostile strings without deleting folklore', () => {
    expect(sanitizeInput('<ghost> betrayal {{7*7}}')).toBe('‹ghost› betrayal {{7*7}}');
  });
});
