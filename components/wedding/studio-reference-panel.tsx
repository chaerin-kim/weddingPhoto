import { COUPLE_STUDIO_REFERENCES, WEDDING_PORTFOLIOS } from '@/lib/wedding-samples';

export function StudioReferencePanel({ couple }: { couple: boolean }) {
  return (
    <details className={couple
      ? 'rounded-xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-sm'
      : 'border-t border-stone-200 pt-3 text-sm'}>
      <summary className="cursor-pointer font-semibold text-stone-800">
        {couple ? '실제 스튜디오 라인업과 추천 커플 컷' : '실제 웨딩 스튜디오 포트폴리오'}
      </summary>
      <ul aria-label="웨딩 스튜디오 라인업" className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {WEDDING_PORTFOLIOS.map(({ studio, url, description }) => (
          <li key={studio}>
            <a href={url} target="_blank" rel="noreferrer" className="block h-full rounded-lg border border-stone-200 bg-white px-3 py-2 hover:border-wine-300 focus-visible:outline-wine-700">
              <span className="block font-medium text-wine-800">{studio} <span aria-hidden="true">↗</span></span>
              <span className="text-xs text-stone-600">{description}</span>
            </a>
          </li>
        ))}
      </ul>
      {couple && (
        <div className="mt-4 space-y-2 border-t border-stone-200 pt-3">
          <h4 className="font-semibold text-stone-800">커플 촬영 참고 컷</h4>
          <ul className="space-y-1">
            {COUPLE_STUDIO_REFERENCES.map(({ studio, label, direction, photoUrl }) => (
              <li key={photoUrl}>
                <a href={photoUrl} target="_blank" rel="noreferrer" className="block rounded-lg px-2 py-2 hover:bg-white focus-visible:outline-wine-700">
                  <span className="block font-medium text-wine-800">{label} <span aria-hidden="true">↗</span></span>
                  <span className="block text-xs leading-relaxed text-stone-600">{studio} · {direction}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs leading-relaxed text-stone-600">원본은 스튜디오 사이트에서 열립니다. 사용 허락을 받은 사진은 ‘직접 올리기’에서 화보 샘플로 쓸 수 있어요.</p>
        </div>
      )}
    </details>
  );
}
