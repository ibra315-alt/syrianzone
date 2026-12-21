import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/Lib/utils';
import { Button } from '@/Components/ui/button';
import { ScrollArea } from '@/Components/ui/scroll-area';
import { useTileActions } from './TileChrome';

// Every widget's chrome and every non-happy state lives here, so no widget ships
// its own spinner and they all degrade the same way.
//
// scroll: the shell wraps the body in a shadcn ScrollArea by default, so list
// widgets get one styled, auto-hiding scrollbar instead of the native one. A
// widget that owns its own scroll region (notes' textarea, todo's list) passes
// scroll={false} and manages it, so the two never stack.
export function WidgetShell(props: {
  title: string;
  icon: LucideIcon;
  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyText?: string;
  onRetry?: () => void;
  scroll?: boolean;
  children?: ReactNode;
}) {
  const Icon = props.icon;
  const showBody = !props.loading && !props.error && !props.empty;
  const scroll = props.scroll ?? true;
  const tileActions = useTileActions();

  return (
    <div dir="rtl" aria-busy={props.loading || props.refreshing} className="sz-tile relative flex h-full min-h-0 flex-col overflow-hidden rounded-xl border bg-card">
      {/* No live region here: a board of polling tiles would talk on every
          background refetch. aria-busy is enough for the loading state. */}

      {/* The border, the header and the icon chip take the tile's category
          colour (sz-tile* in app.css). The chip is taller than the title's
          line; -my-1 keeps the header the same height. */}
      <div className="sz-tile-head flex shrink-0 items-center gap-2 border-b px-3 py-2">
        <span className="sz-tile-chip -my-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{props.title}</h2>
        {tileActions}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {!props.loading && props.error && (
          <div role="alert" className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center">
            <p className="text-sm text-destructive">{props.error}</p>
            {props.onRetry && (
              <Button type="button" variant="outline" size="sm" onClick={props.onRetry}>
                إعادة المحاولة
              </Button>
            )}
          </div>
        )}

        {!props.loading && !props.error && props.empty && (
          <div className="flex h-full items-center justify-center p-3">
            <p className="text-center text-sm text-muted-foreground">{props.emptyText ?? 'لا توجد بيانات'}</p>
          </div>
        )}

        {/* Radix wraps the children in a div of its own; as a block it is only
            as tall as its content, so a widget's h-full resolved to nothing and
            centred or bottom-pinned bodies sat at the top. A grid at least the
            viewport's height lets the body fill the tile and still grow to scroll. */}
        {showBody && (scroll ? <ScrollArea className="h-full" viewportClassName="[&>div]:!grid [&>div]:min-h-full">{props.children}</ScrollArea> : props.children)}
      </div>
    </div>
  );
}
