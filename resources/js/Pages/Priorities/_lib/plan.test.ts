import { describe, expect, it } from 'vitest';
import {
  EMPTY_PLAN, agreement, decodePlan, encodePlan, headline, isComplete, isSamePlan, leaders, needs, planText, remaining,
  stepped, tangle, toggledSubFile, unready, withPoints, type Plan,
} from './plan';
import { encodeShareState } from '../shareState';

const plan = (points: Record<string, number>, subFiles: string[] = []): Plan => ({ points, subFiles });

describe('spending the hundred points', () => {
  it('never goes over the budget or under zero', () => {
    const spent = plan({ economy: 60, justice: 30 });
    expect(withPoints(spent, 'housing', 50).points.housing).toBe(10);
    expect(withPoints(spent, 'economy', -5).points.economy).toBe(0);
    expect(remaining(spent)).toBe(10);
    expect(spent.points).toEqual({ economy: 60, justice: 30 });
  });

  it('steps to the next multiple of five, or by whatever is left', () => {
    expect(stepped(plan({ economy: 0 }), 'economy', 1).points.economy).toBe(5);
    expect(stepped(plan({ economy: 33 }), 'economy', 1).points.economy).toBe(35);
    expect(stepped(plan({ economy: 33 }), 'economy', -1).points.economy).toBe(30);
    expect(stepped(plan({ economy: 97 }), 'justice', 1).points.justice).toBe(3);
    expect(stepped(plan({ economy: 0 }), 'economy', -1).points.economy).toBe(0);
  });
});

describe('the headline', () => {
  it('waits for the whole budget', () => {
    expect(isComplete(plan({ economy: 99 }))).toBe(false);
    expect(headline(plan({ economy: 99 }))).toBeNull();
    expect(leaders(EMPTY_PLAN)).toEqual([]);
  });

  it('is the persona of the one file that leads', () => {
    const result = headline(plan({ economy: 40, justice: 35, housing: 25 }));
    expect(result?.leaders.map((topic) => topic.id)).toEqual(['economy']);
    expect(result?.title).toBe(result?.leaders[0].persona.title);
  });

  it('says so when files share the lead, instead of naming the first in the list', () => {
    const two = headline(plan({ justice: 50, security: 50 }));
    expect(two?.leaders.map((topic) => topic.id)).toEqual(['justice', 'security']);
    expect(two?.title).toBe('العدالة والأمن أولاً');
    expect(two?.desc).toBe('تساوت أولوياتك: 50 نقطة لكلٍّ منهما.');

    const five = headline(plan({ economy: 20, justice: 20, housing: 20, security: 20, politics: 20 }));
    expect(five?.leaders).toHaveLength(5);
    expect(five?.desc).toBe('تساوت أولوياتك: 20 نقطة لكلٍّ منها.');
  });
});

describe('sub-files', () => {
  it('toggles one and stops at the limit', () => {
    const one = toggledSubFile(EMPTY_PLAN, 'salaries');
    expect(one.subFiles).toEqual(['salaries']);
    expect(toggledSubFile(one, 'salaries').subFiles).toEqual([]);

    const full = plan({}, ['salaries', 'private_sector', 'agriculture_industry', 'corruption_trials', 'arms_control']);
    expect(toggledSubFile(full, 'drug_rehab')).toBe(full);
    expect(toggledSubFile(full, 'salaries').subFiles).toHaveLength(4);
  });

  it('names what a choice needs first, until it is chosen too', () => {
    const [open] = needs(plan({}, ['drug_rehab']));
    expect(open.missing.map((sub) => sub.id)).toEqual(['arms_control']);
    expect(open.warning).not.toBe('');

    const met = needs(plan({}, ['drug_rehab', 'arms_control']));
    expect(met[0].missing).toEqual([]);
    expect(met[0].dependent).toBe(true);
    expect(met[1].dependent).toBe(false);
  });

  it('keeps a file waiting until everything its choices need is chosen', () => {
    expect([...unready(EMPTY_PLAN)]).toEqual([]);
    expect([...unready(plan({}, ['corruption_trials']))]).toEqual(['economy']);
    expect([...unready(plan({}, ['corruption_trials', 'digital_banking']))]).toEqual(['economy']);
    expect([...unready(plan({}, ['corruption_trials', 'digital_banking', 'civil_registry_digital']))]).toEqual([]);
  });

  it('measures how tangled the plan is, up to 100', () => {
    expect(tangle(EMPTY_PLAN).value).toBe(10);
    expect(tangle(plan({}, ['drug_rehab'])).value).toBe(43);
    expect(tangle(plan({}, ['drug_rehab', 'political_parties', 'slum_reconstruction', 'abroad_naturalization', 'transportation_network'])).value).toBe(100);
  });
});

describe('comparing two plans', () => {
  it('counts the points both gave to the same files', () => {
    expect(agreement(plan({ economy: 100 }), plan({ economy: 100 }))).toBe(100);
    expect(agreement(plan({ economy: 100 }), plan({ justice: 100 }))).toBe(0);
    expect(agreement(plan({ economy: 60, justice: 40 }), plan({ economy: 35, justice: 45, housing: 20 }))).toBe(75);
  });
});

describe('plans kept in a link or on the device', () => {
  it('reads what it wrote and refuses anything else', () => {
    const mine = plan({ economy: 60, justice: 40 }, ['salaries']);
    const state = encodeShareState(mine);
    expect(decodePlan(state)).toEqual(mine);
    expect(decodePlan(encodePlan({ ...mine, governorate: 'hama' }))?.governorate).toBe('hama');
    expect(decodePlan(encodePlan({ ...EMPTY_PLAN, governorate: 'hama' }))?.governorate).toBe('hama');
    expect(decodePlan('')).toBeNull();
    expect(decodePlan('not a plan')).toBeNull();
    expect(decodePlan(encodeShareState({ points: { bogus: 5 }, subFiles: [] }))).toBeNull();
  });

  it('knows a plan again after its owner says where they are from', () => {
    const mine = plan({ economy: 60, justice: 40 }, ['salaries']);
    expect(isSamePlan(mine, { ...mine, governorate: 'hama' })).toBe(true);
    expect(isSamePlan(mine, plan({ economy: 55, justice: 45 }, ['salaries']))).toBe(false);
  });
});

describe('the text to paste', () => {
  it('leads with the result, lists the top three, and carries the link', () => {
    const text = planText(plan({ economy: 60, justice: 30, housing: 10 }, ['salaries']), 'https://syrian.zone/priorities?state=x');
    const lines = text.split('\n');
    expect(lines[0]).toContain('أولوياتي لسوريا');
    expect(text).toContain('1. الملف الاقتصادي ومعالجة الفساد: 60%');
    expect(text).toContain('تحسين الرواتب وإصلاح هيكل التوظيف الحكومي');
    expect(lines.at(-1)).toBe('https://syrian.zone/priorities?state=x');
  });

  it('leaves out files that got nothing', () => {
    expect(planText(plan({ economy: 100 }), 'x')).not.toContain('2.');
  });
});
