import { MapPin } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { GOVERNORATES } from '@/Domain/geography/governorates';

const NONE = 'none';

interface Props {
  value: string | undefined;
  onChange: (governorate: string | undefined) => void;
}

/**
 * Whose landmark stands behind the street. It is asked for here, not taken from
 * the site's location, because it goes into the picture and the link.
 */
export default function GovernorateSelect({ value, onChange }: Props) {
  return (
    <Select value={value ?? ''} onValueChange={(next) => onChange(next === NONE ? undefined : next)}>
      <SelectTrigger dir="rtl" aria-label="محافظتك"
        className="relative z-10 h-10 w-auto gap-1.5 rounded-full border-border bg-card/85 px-3 text-[13px] font-semibold text-foreground backdrop-blur">
        <MapPin className="size-4 shrink-0" aria-hidden="true" />
        <SelectValue placeholder="محافظتك" />
      </SelectTrigger>
      <SelectContent dir="rtl">
        {GOVERNORATES.map(({ id, nameAr }) => <SelectItem key={id} value={id}>{nameAr}</SelectItem>)}
        {value && <SelectItem value={NONE}>بلا محافظة</SelectItem>}
      </SelectContent>
    </Select>
  );
}
