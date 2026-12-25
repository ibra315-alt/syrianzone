import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { LogIn, Play, Share2, Trophy, UserMinus, X } from 'lucide-react';

import MainLayout from '@/Layouts/MainLayout';
import { cardLeaderboardPath, cardLobbyPath, cardTablePath } from '@/Domain/cards/api';
import type { CardAction, CardTable } from '@/Domain/cards/types';
import { googleLoginHref } from '@/Lib/authRedirect';
import { confirmDialog } from '@/Lib/confirm';
import { shareOrCopy } from '@/Lib/webShare';
import GameShell from '../_components/GameShell';
import HeaderButton from '../_components/HeaderButton';
import HeaderPortal from '../_components/HeaderPortal';
import { TarneebRules } from '../_components/Tarneeb';
import { TrixRules } from '../_components/Trix';
import { actionClass } from '../_components/arbaa/parts';
import OnlineCardTable from '../_components/cards/OnlineCardTable';
import WaitingSeats from '../_components/cards/WaitingSeats';
import { GAME_TITLE, endText, statusText } from '../_lib/cardOnline';
import { useOnlineTable } from '../_lib/useOnlineTable';

export default function Online({ table: initial }: { table: CardTable }) {
  const user = usePage<{ auth?: { user: { id: number } | null } }>().props.auth?.user ?? null;
  const { table, api, busy, announcement, syncError, hasHandle, timeLeft, act } = useOnlineTable(initial, user);
  const game = table.game;
  const code = table.code;

  const send = (action: CardAction) => void act(() => api.act(code, table.step, action), 'تعذّر تنفيذ الحركة.');

  const share = async () => {
    const url = new URL(cardTablePath(game, code), window.location.origin).toString();
    const text =
      table.status === 'waiting'
        ? `تعال العب ${GAME_TITLE[game]} معي أونلاين على المساحة السورية، في مقعد فاضي:`
        : `طاولة ${GAME_TITLE[game]} أونلاين على المساحة السورية`;
    await shareOrCopy({ title: GAME_TITLE[game], text, url }, { successMessage: table.status === 'waiting' ? 'نُسخ رابط الدعوة' : 'نُسخ رابط الطاولة' });
  };

  const cancel = async () => {
    const confirmed = await confirmDialog({
      title: 'إلغاء الطاولة؟',
      description: 'لن يتمكن أحد من الجلوس إليها بعد إلغائها.',
      confirmText: 'إلغاء الطاولة',
      cancelText: 'إبقاؤها',
      destructive: true,
    });
    if (confirmed) await act(() => api.cancel(code), 'تعذّر إلغاء الطاولة.', 'أُلغيت الطاولة.');
  };

  const start = async () => {
    const empty = table.seats.filter((s) => !s.player).length;
    if (empty > 0) {
      const confirmed = await confirmDialog({
        title: 'ابدأ اللعب الآن؟',
        description: `يلعب الحاسوب في ${empty === 1 ? 'المقعد الفارغ' : `المقاعد الفارغة (${empty})`}، ولا يجلس أحد بعد البدء.`,
        confirmText: 'وزّع الورق',
        cancelText: 'انتظر اللاعبين',
      });
      if (!confirmed) return;
    }
    await act(() => api.start(code), 'تعذّر بدء اللعب.');
  };

  const me = table.my_seat;
  const creator = me !== null && me === table.creator_seat;
  const rules = game === 'tarneeb' ? <TarneebRules /> : <TrixRules />;

  const headerActions = (
    <HeaderPortal>
      <HeaderButton icon={Share2} onClick={() => void share()} title={table.status === 'waiting' ? 'نسخ رابط الدعوة أو مشاركته' : 'مشاركة رابط الطاولة'}>
        {table.status === 'waiting' ? 'رابط الدعوة' : 'مشاركة'}
      </HeaderButton>
      <Link
        href={cardLeaderboardPath(game)}
        className="flex shrink-0 items-center gap-1.5 rounded-xl border border-input bg-background px-3 py-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <Trophy className="h-4 w-4" aria-hidden />
        <span>المتصدرون</span>
      </Link>
    </HeaderPortal>
  );

  if (table.status === 'waiting' || table.status === 'cancelled') {
    return (
      <MainLayout>
        <GameShell slug={game} width="default" rules={rules} world trail={[{ label: 'طاولة أونلاين' }]}>
          {headerActions}
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
            <p className="sr-only" aria-live="polite">
              {announcement}
            </p>
            {table.status === 'cancelled' ? (
              <div className="rounded-2xl border border-border bg-card p-4 text-sm">
                <p className="font-bold">{endText(table)}</p>
                <Link href={cardLobbyPath(game)} className={actionClass('primary', 'mt-3')}>
                  طاولة جديدة
                </Link>
              </div>
            ) : (
              <>
                <p className="text-center font-bold">{statusText(table)}</p>
                <WaitingSeats
                  table={table}
                  busy={busy}
                  canSit={!!user && hasHandle === true}
                  onSit={(seat) =>
                    void act(() => api.join(code, seat), 'تعذّر الجلوس.', me === null ? 'جلست إلى الطاولة.' : undefined)
                  }
                />
                {!user ? (
                  <a href={googleLoginHref(cardTablePath(game, code))} className={actionClass('primary')}>
                    <LogIn className="h-4 w-4" aria-hidden />
                    سجّل الدخول لتجلس إلى الطاولة
                  </a>
                ) : hasHandle === false ? (
                  <Link href={cardLobbyPath(game)} className={actionClass('primary')}>
                    اختر اسماً مستعاراً أولاً
                  </Link>
                ) : null}
                <div className="flex flex-wrap justify-center gap-2">
                  {creator && (
                    <>
                      <button type="button" onClick={() => void start()} disabled={busy} className={actionClass('primary', 'flex-1')}>
                        <Play className="h-4 w-4" aria-hidden />
                        ابدأ اللعب
                      </button>
                      <button type="button" onClick={() => void cancel()} disabled={busy} className={actionClass('quiet')}>
                        <X className="h-4 w-4" aria-hidden />
                        إلغاء الطاولة
                      </button>
                    </>
                  )}
                  {me !== null && !creator && (
                    <button type="button" onClick={() => void act(() => api.leave(code), 'تعذّر مغادرة المقعد.')} disabled={busy} className={actionClass('quiet')}>
                      <UserMinus className="h-4 w-4" aria-hidden />
                      غادر المقعد
                    </button>
                  )}
                  <button type="button" onClick={() => void share()} className={actionClass(creator ? 'quiet' : 'primary')}>
                    <Share2 className="h-4 w-4" aria-hidden />
                    انسخ رابط الدعوة
                  </button>
                </div>
              </>
            )}
            {syncError && (
              <p role="status" className="text-center text-xs text-destructive">
                تعذّر تحديث الطاولة، نعيد المحاولة تلقائياً…
              </p>
            )}
          </div>
        </GameShell>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <GameShell slug={game} width="default" rules={rules} fit world trail={[{ label: 'طاولة أونلاين' }]}>
        {headerActions}
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
        <OnlineCardTable
          table={table}
          busy={busy}
          timeLeft={timeLeft}
          syncError={syncError}
          signedIn={!!user}
          send={send}
          reclaim={() => void act(() => api.reclaim(code), 'تعذّر استعادة مقعدك.')}
        />
      </GameShell>
    </MainLayout>
  );
}
