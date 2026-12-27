import { COUPLE_STUDIO_MOODS, COUPLE_STUDIO_REFERENCES } from '@/lib/wedding-samples';

export function StudioMoodPicker({ value, onChange }: { value: string | null; onChange: (id: string) => void }) {
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-stone-600">실제 촬영 컷에서 고른 빛과 구도를 적용해요. 무드를 고르면 두 사람의 얼굴 사진만 올려도 됩니다.</p>
      <div role="radiogroup" aria-label="커플 촬영 무드" className="grid grid-cols-2 gap-2.5">
        {COUPLE_STUDIO_MOODS.map((mood) => {
          const selected = value === mood.id;
          const source = COUPLE_STUDIO_REFERENCES.find(({ id }) => id === mood.referenceId);
          return (
            <div key={mood.id} className={`flex min-w-0 flex-col overflow-hidden rounded-xl border transition-colors ${selected ? 'border-archive-sage bg-archive-leaf' : 'border-archive-line bg-white hover:border-archive-sage'}`}>
              <label className="relative block min-h-28 flex-1 cursor-pointer rounded-t-xl px-3 py-3 focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-archive-rose-ink sm:px-4">
                <input type="radio" name="couple-studio-mood" value={mood.id} checked={selected} onChange={() => onChange(mood.id)} className="sr-only" />
                <span className="mb-2 flex flex-wrap items-center justify-between gap-1.5 text-xs text-stone-600">
                  <span>{mood.formatLabel}</span>
                  <span aria-hidden="true" className="flex -space-x-0.5">
                    {mood.palette.map((color) => <span key={color} className="h-3.5 w-3.5 rounded-full border border-white/60" style={{ backgroundColor: color }} />)}
                  </span>
                </span>
                <span className="block font-display text-lg font-semibold text-archive-ink">{mood.label}</span>
                <span className="mt-0.5 block text-sm leading-snug text-stone-600">{mood.description}</span>
              </label>
              {source && (
                <a href={source.photoUrl} target="_blank" rel="noreferrer" className="block border-t border-archive-line px-3 py-2.5 text-xs font-medium text-stone-700 hover:bg-white/70 hover:underline focus-visible:outline-archive-rose-ink sm:px-4">
                  {source.studio} 원본 화보 <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
