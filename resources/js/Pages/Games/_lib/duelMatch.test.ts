import { describe, expect, it } from 'vitest';
import { addResult, duelResult, newSitting, nextSitting, outcomeFor, type Sitting } from './duelMatch';

const NEW = newSitting<'w' | 'b'>('w');
const FRIENDS = newSitting<'w' | 'b'>('w', 'friend');

describe('duelMatch', () => {
  it('says how a game ended for each side', () => {
    expect(outcomeFor(null, 'w')).toBe('draw');
    expect(outcomeFor('w', 'w')).toBe('win');
    expect(outcomeFor('w', 'b')).toBe('loss');
  });

  it('counts wins for the reader, or for each side between two friends', () => {
    expect(addResult({ ...NEW, human: 'b' }, 'b', 'w')).toEqual([1, 0]);
    expect(addResult({ ...NEW, human: 'b' }, 'w', 'w')).toEqual([0, 1]);
    expect(addResult(FRIENDS, 'b', 'w')).toEqual([0, 1]);
    expect(addResult(NEW, null, 'w')).toEqual([0, 0]);
  });

  it('brings the next rival after a win and keeps the one who won', () => {
    expect(nextSitting(NEW, 'w', 'b')).toMatchObject({ human: 'b', rival: 1 });
    expect(nextSitting({ ...NEW, human: 'b' }, 'w', 'w')).toMatchObject({ human: 'w', rival: 0 });
    expect(nextSitting({ ...NEW, rival: 2 }, 'w', 'b').rival).toBe(0);
    expect(nextSitting(NEW, undefined, 'b')).toMatchObject({ human: 'b', rival: 0 });
  });

  it('changes nothing between friends', () => {
    expect(nextSitting(FRIENDS, 'w', 'b')).toEqual(FRIENDS);
  });

  it('tells the last win as a win over all three', () => {
    const last: Sitting<'w' | 'b'> = { ...NEW, rival: 2, tally: [3, 1] };
    expect(duelResult('arbaa', last, 'win').title).toBe('غلبت الكل!');
    expect(duelResult('arbaa', last, 'win').result.sides[1]).toMatchObject({ name: 'مكدوس، هادي ونور', total: '1' });
    expect(duelResult('arbaa', NEW, 'win').title).toBe('فزت!');
    expect(duelResult('arbaa', NEW, 'loss').title).toBe('الفوز لمكدوس');
  });
});
