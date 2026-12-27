'use client';

import Image from 'next/image';
import { downloadBase64Image } from '@/lib/download';
import type { EditHistory } from '@/lib/use-edit-history';
import { PhotoComparison } from './photo-comparison';

interface ResultPanelProps {
  history: EditHistory;
  error: string | null;
  onContinueEdit: () => void;
  isGenerating?: boolean;
  demo?: boolean;
}

const secondaryButton = 'rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:border-wine-700 hover:text-wine-700 focus-visible:outline-wine-700 disabled:opacity-40 disabled:hover:border-stone-300 disabled:hover:text-stone-700';

export function ResultPanel({ history, error, onContinueEdit, isGenerating, demo }: ResultPanelProps) {
  const { selected, versions, previous, next, select } = history;
  if (!selected && !error) return null;
  const output = selected ? `data:${selected.mimeType};base64,${selected.base64}` : '';

  return (
    <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-card sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold text-stone-900">{demo ? '색조 연습 결과' : selected?.moodLabel || '웨딩 화보 결과'}</h2>
        {selected && <p aria-live="polite" className="text-sm font-medium text-wine-700">버전 {selected.id}</p>}
      </div>

      {error && <p role="alert" className="rounded-lg border border-wine-200 bg-wine-50 p-4 text-sm text-wine-800">{error}</p>}

      {selected && (
        <>
          {selected.source ? (
            <PhotoComparison key={selected.id} before={selected.source} sourceLabel={selected.sourceLabel} after={output} />
          ) : (
            <div className="grid place-items-center rounded-xl bg-[#f1eee6] p-2 sm:p-4">
              <Image unoptimized src={output} alt={`${selected.moodLabel || '웨딩'} 커플 화보 결과`} width={1024} height={1536} className="h-auto max-h-[70svh] w-auto max-w-full rounded-lg object-contain" />
            </div>
          )}

          {selected.identityReference && (
            <details className="rounded-lg border border-stone-200 px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-stone-700">{selected.partnerIdentityReference ? '두 사람의 참고 사진 확인' : '본인 얼굴 사진 확인'}</summary>
              <div className={selected.partnerIdentityReference ? 'mt-3 grid grid-cols-2 gap-3' : 'mt-3'}>
                <div className="space-y-1">
                  {selected.partnerIdentityReference && <p className="text-xs text-stone-600">왼쪽 인물</p>}
                  <Image unoptimized src={selected.identityReference} alt={selected.partnerIdentityReference ? '왼쪽 인물 참고 사진' : '참고한 본인 사진'} width={320} height={320} className="h-auto max-h-64 w-auto max-w-full rounded-lg object-contain" />
                </div>
                {selected.partnerIdentityReference && (
                  <div className="space-y-1">
                    <p className="text-xs text-stone-600">오른쪽 인물</p>
                    <Image unoptimized src={selected.partnerIdentityReference} alt="오른쪽 인물 참고 사진" width={320} height={320} className="h-auto max-h-64 w-auto max-w-full rounded-lg object-contain" />
                  </div>
                )}
              </div>
            </details>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={isGenerating} onClick={onContinueEdit} className="rounded-lg bg-wine-700 px-4 py-3 text-sm font-semibold text-white hover:bg-wine-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine-700 disabled:opacity-50">
              이 결과로 계속 수정하기
            </button>
            <button type="button" onClick={() => downloadBase64Image(selected.base64, selected.mimeType)} className={secondaryButton}>
              사진 다운로드
            </button>
          </div>

          {versions.length > 1 && (
            <section aria-label="편집 이력" className="space-y-3 border-t border-stone-200 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-stone-800">편집 이력</h3>
                <div className="flex gap-2">
                  <button type="button" disabled={!previous} onClick={() => previous && select(previous.id)} className={secondaryButton}>← 이전 결과</button>
                  <button type="button" disabled={!next} onClick={() => next && select(next.id)} className={secondaryButton}>다음 결과 →</button>
                </div>
              </div>
              <ul className="flex gap-2 overflow-x-auto p-1">
                {versions.map((version) => (
                  <li key={version.id} className="shrink-0">
                    <button
                      type="button"
                      aria-pressed={version.id === selected.id}
                      onClick={() => select(version.id)}
                      className={`space-y-1 rounded-lg border p-1.5 text-xs focus-visible:outline-wine-700 ${
                        version.id === selected.id ? 'border-wine-700 bg-wine-50 font-semibold text-wine-800' : 'border-stone-200 text-stone-600 hover:border-wine-300'
                      }`}
                    >
                      <Image unoptimized src={`data:${version.mimeType};base64,${version.base64}`} alt="" width={52} height={60} className="h-[60px] w-[52px] rounded object-cover" />
                      <span className="block">버전 {version.id}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-stone-600">최근 8개 결과가 이 탭에 보관돼요.</p>
            </section>
          )}
        </>
      )}
    </section>
  );
}
