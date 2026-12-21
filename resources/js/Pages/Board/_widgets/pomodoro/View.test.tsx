import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PomodoroView from './View';

function render(rows: number): string {
  return renderToStaticMarkup(
    <PomodoroView
      instanceId="w_pomodoro"
      config={{ work: 25, rest: 5 }}
      span={4}
      rows={rows}
      breakpoint="lg"
      editing={false}
      onConfigChange={() => {}}
    />,
  );
}

describe('PomodoroView', () => {
  it('puts the work/rest switch in the button row on a two-row tile, so nothing is cut off', () => {
    const html = render(2);

    expect(html.indexOf('25:00')).toBeLessThan(html.indexOf('aria-pressed'));
    expect(html.indexOf('aria-pressed')).toBeLessThan(html.indexOf('ابدأ'));
  });

  it('keeps the switch above the readout on a taller tile', () => {
    const html = render(3);

    expect(html.indexOf('aria-pressed')).toBeLessThan(html.indexOf('25:00'));
  });
});
