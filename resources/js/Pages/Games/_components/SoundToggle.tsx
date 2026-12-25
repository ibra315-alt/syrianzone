import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { loadMute, setMute, unlockAudio } from '../_lib/gameAudio';
import { playSound } from '../_lib/gameSounds';
import HeaderButton from './HeaderButton';

/** The sound button in a game's header: one choice for every game, kept on this device. */
export default function SoundToggle(): React.ReactElement {
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    setMuted(loadMute());
    document.addEventListener('pointerdown', unlockAudio, true);
    document.addEventListener('keydown', unlockAudio, true);
    return () => {
      document.removeEventListener('pointerdown', unlockAudio, true);
      document.removeEventListener('keydown', unlockAudio, true);
    };
  }, []);
  return (
    <HeaderButton
      icon={muted ? VolumeX : Volume2}
      aria-label="أصوات اللعبة"
      aria-pressed={!muted}
      title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
      onClick={() => {
        setMute(!muted);
        setMuted(!muted);
        if (muted) playSound('named');
      }}
    />
  );
}
