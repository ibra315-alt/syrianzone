import React, { useEffect, useState } from 'react';
import { Share2 } from 'lucide-react';
import ShareImageDialog from '@/Components/share/ShareImageDialog';
import { gameBySlug, gameEntryHref } from '@/Domain/games/games';
import { playSound } from '../../_lib/gameSounds';
import { streakText } from '../../_lib/place';
import type { LastWord } from '../../_lib/useBanter';
import type { MatchRecord } from '../../_lib/useMatchRecord';
import { worldColours, type WorldColours } from '../../_lib/worldColours';
import Face from '../table/Face';
import PlaceRow from './PlaceRow';
import ResultCard, { type GameResult } from './ResultCard';
import './match.css';

interface MatchEndProps {
  /** What the game says about it: «فزت!». */
  title: string;
  record: MatchRecord;
  result: Omit<GameResult, 'streak'>;
  /** The game's own drawing, for the picture. */
  mark: React.ReactNode;
  onAgain: () => void;
  /** What the table says about it, `seat` being the player's portrait. */
  line: LastWord | null;
  /** The score, as the game shows it. */
  children?: React.ReactNode;
}

/** The end of a match against the computer: the score, the reader's place in the gathering, another match, or a picture of this one. */
export default function MatchEnd({ title, record, result, mark, onAgain, line, children }: MatchEndProps): React.ReactElement {
  /** Set while the picture is open. */
  const [colours, setColours] = useState<WorldColours | null>(null);
  /** The last word stays, unlike the ones during play. */
  const [said, setSaid] = useState(line);
  if (line && line !== said) setSaid(line);
  const streak = streakText(record.stats.streak);
  const onFire = result.won && record.stats.streak >= 3;
  useEffect(() => {
    if (onFire) playSound('streak');
  }, [onFire]);
  const game = gameBySlug(result.slug);
  const score = result.sides.map(({ name, total }) => `${name} ${total}`).join('، ');

  return (
    <div className="sz-tbl__result">
      <p className="sz-tbl__result-title">{title}</p>
      {streak && <p className="sz-end__streak">{streak}</p>}
      {said && (
        <p key={said.key} className="sz-end__said" aria-hidden="true">
          <span className="sz-end__face">
            <Face seat={said.seat} mood={said.sour ? 'sad' : 'happy'} />
          </span>
          <span className="sz-end__words">{said.text}</span>
        </p>
      )}
      <div className="sz-end__score">{children}</div>
      <PlaceRow place={record.place} promoted={record.promoted} />
      <div className="sz-end__keys">
        <button type="button" onClick={onAgain} className="sz-tbl__go">
          لعبة جديدة
        </button>
        <button type="button" onClick={(event) => setColours(worldColours(event.currentTarget))} className="sz-end__share">
          <Share2 className="size-5" aria-hidden="true" />
          شارك
        </button>
      </div>
      {colours && (
        <ShareImageDialog
          open
          onOpenChange={(open) => !open && setColours(null)}
          filename={`syrian-zone-${result.slug}.png`}
          shareTitle={result.headline}
          shareText={`${result.headline} ${score}. ${result.question} https://syrian.zone${gameEntryHref(game)}`}
          allowThemeToggle={false}
          allowFormatToggle
          allowPostOnX
          analyticsModule={`game-${result.slug}`}
          renderCard={({ format, cardRef }) => <ResultCard result={{ ...result, streak }} colours={colours} mark={mark} format={format} cardRef={cardRef} />}
        />
      )}
    </div>
  );
}
