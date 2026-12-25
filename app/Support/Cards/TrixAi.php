<?php

namespace App\Support\Cards;

/**
 * The computer Trix player on the server: the PHP side of _lib/trixAi.ts, so a
 * bot seat online picks the contract and the card the offline opponent would.
 * tests/fixtures/trix-parity.json pins every choice.
 *
 * @phpstan-import-type Deal from Trix
 */
final class TrixAi
{
    /** What the thirteen cards of an ordinary hand add up to. */
    private const ORDINARY_HAND = 104;

    /**
     * The card to play, or null when the only move is to pass (trix contract).
     *
     * @param  Deal  $deal
     */
    public static function choosePlay(array $deal, int $seat, bool $teams): ?string
    {
        $legal = Trix::legalPlays($deal, $seat);
        if ($legal === []) {
            return null;
        }
        if ($deal['contract'] === 'trix') {
            return self::shedPlay($deal, $legal);
        }
        if ($deal['trick'] === []) {
            $safe = array_values(array_filter($legal, fn (string $card) => ! Trix::isPenalty($card, $deal['contract'])));

            return Cards::lowest($safe !== [] ? $safe : $legal);
        }

        $led = Cards::suit($deal['trick'][0]['card']);
        $current = Cards::trickWinner($deal['trick'], null);

        if (! Cards::hasSuit($deal['hands'][$seat], $led)) {
            if ($teams && $current['seat'] === ($seat + 2) % Trix::PLAYERS) {
                return Cards::lowest($legal);
            }
            $penalties = array_values(array_filter($legal, fn (string $card) => Trix::isPenalty($card, $deal['contract'])));

            return Cards::highest($penalties !== [] ? $penalties : $legal);
        }

        $ducks = array_values(array_filter(
            $legal,
            fn (string $card) => ! (Cards::suit($card) === $led && Cards::power($card) > Cards::power($current['card'])),
        ));

        return Cards::lowest($ducks !== [] ? $ducks : $legal);
    }

    /**
     * The contract the kingdom holder names for its hand.
     *
     * @param  list<string>  $hand
     * @param  list<string>  $remaining
     */
    public static function chooseContract(array $hand, array $remaining): string
    {
        $sorted = $remaining;
        usort($sorted, fn (string $a, string $b) => self::fit($hand, $b) <=> self::fit($hand, $a));

        return $sorted[0];
    }

    /**
     * The points a hand is likely to bring its king over an ordinary hand under
     * the same contract. `_lib/trixAi.ts` has the same numbers and says where
     * they come from.
     *
     * @param  list<string>  $hand
     */
    public static function fit(array $hand, string $contract): float
    {
        $above = array_sum(array_map(Cards::power(...), $hand)) - self::ORDINARY_HAND;
        $count = fn (callable $is): int => count(array_filter($hand, $is));

        return match ($contract) {
            'queens' => -0.85 * $above - 5 * ($count(fn (string $c) => Cards::rank($c) === 12) - 1),
            'diamonds' => -1.35 * $above + 5 * ($count(fn (string $c) => Cards::suit($c) === 'D') - 3.25),
            'tricks' => -2 * $above,
            'kingOfHearts' => -0.7 * $above + (in_array('H13', $hand, true) ? 13.5 : -4.5),
            default => 32 * (2 - $count(fn (string $c) => Cards::power($c) <= 3)),
        };
    }

    /**
     * @param  list<string>  $legal
     * @param  Deal  $deal
     */
    private static function shedPlay(array $deal, array $legal): string
    {
        $groups = Cards::bySuit($deal['hands'][$deal['turn']]);
        usort($legal, fn (string $a, string $b) => (count($groups[Cards::suit($b)]) - count($groups[Cards::suit($a)]))
            ?: (Cards::power($b) - Cards::power($a)));

        return $legal[0];
    }
}
