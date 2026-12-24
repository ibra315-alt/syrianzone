import { describe, expect, it } from 'vitest';
import { GOVERNORATES } from '@/Domain/geography/governorates';
import { LANDMARKS } from './Landmark';

describe('the landmark on the horizon', () => {
  it('stands for every governorate and for nothing else', () => {
    expect(Object.keys(LANDMARKS).toSorted()).toEqual(GOVERNORATES.map(({ id }) => id).toSorted());
  });
});
