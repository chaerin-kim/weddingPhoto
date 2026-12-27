'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BOARD_CATEGORIES, WEDDING_BOARD, type BoardAction, type BoardCategory, type BoardItem } from '@/lib/wedding-board';
import { CANDID_STUDIO_MOODS } from '@/lib/wedding-samples';

const FAVORITES_KEY = 'wedding-archive:saved';
const FAVORITES_CHANGED = 'wedding-archive:saved-change';
const EMPTY = '[]';

function readSaved() {
  try {
    return window.localStorage.getItem(FAVORITES_KEY) || EMPTY;
  } catch {
    return EMPTY;
  }
}

function subscribeSaved(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener(FAVORITES_CHANGED, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(FAVORITES_CHANGED, notify);
  };
}

function readIds(raw: string): string[] {
  try {
    const ids: unknown = JSON.parse(raw);
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-archive-rose-ink';

const filterColors: Record<BoardCategory, string> = {
  all: 'border-archive-sky bg-archive-frost text-archive-ink',
  couple: 'border-archive-rose bg-archive-petal text-archive-rose-ink',
  solo: 'border-archive-sky bg-archive-powder text-archive-ink',
  dress: 'border-archive-lavender bg-archive-lilac text-archive-ink',
  details: 'border-archive-sage bg-archive-leaf text-archive-ink',
};

function SaveButton({ item, saved, toggle }: { item: BoardItem; saved: boolean; toggle: () => void }) {
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={`${item.title} ${saved ? '저장 취소' : '저장'}`}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border text-2xl leading-none transition-colors ${focusRing} ${
        saved ? 'border-archive-rose bg-archive-blush text-archive-rose-ink' : 'border-white/70 bg-archive-paper/95 text-archive-ink hover:bg-archive-petal'
      }`}
    >
      <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
    </button>
  );
}

export function WeddingBoard({ onCreate, isGenerating }: { onCreate: (action: BoardAction) => void; isGenerating: boolean }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<BoardCategory>('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [openItem, setOpenItem] = useState<BoardItem | null>(null);
  const [saveError, setSaveError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const savedIds = readIds(useSyncExternalStore(subscribeSaved, readSaved, () => EMPTY));
  const saved = new Set(savedIds);
  const savedCount = WEDDING_BOARD.filter(({ id }) => saved.has(id)).length;
  const words = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const items = WEDDING_BOARD.filter((item) => {
    const wordsToMatch = `${item.title} ${item.description} ${item.tags}`.toLocaleLowerCase();
    return (category === 'all' || item.category === category)
      && (!savedOnly || saved.has(item.id))
      && words.every((word) => wordsToMatch.includes(word));
  });

  useEffect(() => {
    if (openItem && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [openItem]);

  function toggleSaved(id: string) {
    const current = new Set(readIds(readSaved()));
    if (current.has(id)) current.delete(id);
    else current.add(id);
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([...current]));
      window.dispatchEvent(new Event(FAVORITES_CHANGED));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }

  function clearFilters() {
    setQuery('');
    setCategory('all');
    setSavedOnly(false);
  }

  return (
    <main id="wedding-board" className="mx-auto max-w-[1680px] px-4 pb-12 pt-4 sm:px-7 sm:pt-6 lg:px-10">
      <div className="mb-5 space-y-4 rounded-[1.5rem] border border-archive-line/60 bg-[linear-gradient(115deg,#f7c8d36b_0%,#fffcf7_43%,#d8cae87a_72%,#c9e1f0ad_100%)] p-4 sm:space-y-5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.055em] text-archive-ink sm:text-4xl">웨딩 무드보드</h1>
          <div className="flex gap-1 rounded-full border border-white/80 bg-white/60 p-1" role="group" aria-label="보드 보기">
            <button type="button" aria-pressed={!savedOnly} onClick={() => setSavedOnly(false)} className={`rounded-full px-3 py-2 text-xs font-semibold sm:text-sm ${focusRing} ${!savedOnly ? 'bg-archive-ink text-white' : 'text-archive-muted'}`}>둘러보기</button>
            <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(true)} className={`rounded-full px-3 py-2 text-xs font-semibold sm:text-sm ${focusRing} ${savedOnly ? 'bg-archive-ink text-white' : 'text-archive-muted'}`}>저장한 사진 {savedCount}</button>
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-[minmax(240px,360px)_1fr]">
          <div className="relative">
            <label htmlFor="board-search" className="sr-only">무드보드 검색</label>
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-lg text-archive-muted">⌕</span>
            <input id="board-search" type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="커플, 자연광, 부케 검색" className={`h-11 w-full rounded-full border border-archive-line/70 bg-white/80 pl-10 pr-3 text-base text-archive-ink placeholder:text-archive-muted sm:text-sm ${focusRing}`} />
          </div>
          <div role="group" aria-label="무드보드 카테고리" className="flex flex-wrap items-center gap-2 lg:justify-end">
            {BOARD_CATEGORIES.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)} className={`rounded-full border px-3 py-2 text-xs font-medium sm:px-3.5 sm:text-sm ${focusRing} ${category === id ? filterColors[id] : 'border-archive-line bg-archive-paper text-archive-muted hover:bg-archive-frost'}`}>{label}</button>
            ))}
          </div>
        </div>
      </div>

      <details className="mb-5 rounded-2xl border border-archive-line bg-archive-paper px-4 py-3">
        <summary className={`w-fit cursor-pointer text-sm font-semibold text-archive-ink ${focusRing}`}>자연스러운 웨딩 스냅 무드</summary>
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
          {CANDID_STUDIO_MOODS.map((mood) => (
            <button
              key={mood.id}
              type="button"
              disabled={isGenerating}
              onClick={() => onCreate({ kind: 'mood', id: mood.id, people: mood.people })}
              className={`rounded-xl border border-archive-line px-3 py-3 text-left hover:border-archive-sky hover:bg-archive-frost disabled:opacity-50 ${focusRing}`}
            >
              <span className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-xs text-archive-muted">
                {mood.people === 1 ? '1인 화보' : '커플 화보'}
                <span aria-hidden="true" className="flex gap-0.5">
                  {mood.palette.map((color) => <span key={color} className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />)}
                </span>
              </span>
              <span className="block break-keep text-sm font-semibold leading-snug text-archive-ink">{mood.label}</span>
            </button>
          ))}
        </div>
      </details>

      {saveError && <p role="alert" className="mb-3 text-sm text-wine-800">브라우저 저장 공간을 사용할 수 없습니다.</p>}
      {items.length ? (
        <ul aria-label="웨딩 사진 보드" className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4 xl:columns-5">
          {items.map((item) => (
            <li key={item.id} className="mb-4 break-inside-avoid sm:mb-5">
              <div className="relative">
                <button type="button" onClick={() => setOpenItem(item)} aria-label={`${item.title} 사진 보기`} className={`group relative block w-full overflow-hidden rounded-xl bg-archive-frost text-left sm:rounded-2xl ${focusRing}`} style={{ aspectRatio: item.ratio }}>
                  <Image src={item.image} alt={item.title} fill sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" className="object-cover object-[50%_26%] transition-transform duration-300 motion-safe:group-hover:scale-[1.035]" />
                </button>
                <div className="absolute right-2 top-2">
                  <SaveButton item={item} saved={saved.has(item.id)} toggle={() => toggleSaved(item.id)} />
                </div>
              </div>
              <div className="px-0.5 pt-2">
                <h2 className="break-keep text-sm font-semibold leading-snug text-archive-ink">{item.title}</h2>
                <p className="mt-0.5 truncate text-xs leading-snug text-archive-muted">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-archive-sky bg-archive-frost/60 px-5 py-12 text-center">
          <p role="status" className="text-sm text-stone-700">{savedOnly && savedCount === 0 ? '아직 저장한 사진이 없어요.' : '조건에 맞는 사진이 없어요.'}</p>
          <button type="button" onClick={clearFilters} className={`mt-3 rounded-full border border-archive-sky px-4 py-2 text-sm font-medium text-archive-ink ${focusRing}`}>전체 사진 보기</button>
        </div>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="board-photo-heading"
        onClose={() => setOpenItem(null)}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        className="w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-2xl bg-archive-paper p-0 text-archive-ink shadow-2xl backdrop:bg-archive-ink/65"
      >
        {openItem && (
          <div className="relative grid overflow-hidden sm:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <button type="button" autoFocus onClick={() => dialog.current?.close()} aria-label="사진 닫기" className={`absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full border border-archive-line bg-archive-paper text-2xl leading-none text-archive-ink ${focusRing}`}>×</button>
            <div className="relative h-[46svh] min-h-56 bg-archive-frost sm:h-[65svh]">
              <Image src={openItem.image} alt={openItem.title} fill sizes="(min-width: 640px) 52vw, 95vw" className="object-contain" />
            </div>
            <div className="flex flex-col justify-center gap-4 p-5 sm:p-8">
              <h2 id="board-photo-heading" className="font-display text-3xl font-semibold tracking-tight">{openItem.title}</h2>
              <p className="text-sm leading-relaxed text-archive-muted">{openItem.description}</p>
              {openItem.generated && <p className="text-xs text-archive-muted">AI 화보 샘플</p>}
              {openItem.credit && <a href={openItem.credit.url} target="_blank" rel="noreferrer" className={`w-fit text-xs font-medium text-archive-rose-ink underline underline-offset-4 ${focusRing}`}>{openItem.credit.name} ↗</a>}
              {saveError && <p role="alert" className="text-sm text-wine-800">브라우저에 사진을 저장하지 못했어요.</p>}
              <div className="flex flex-wrap items-center gap-2">
                {openItem.action && (
                  <button type="button" disabled={isGenerating} onClick={() => {
                    const action = openItem.action;
                    if (!action) return;
                    dialog.current?.close();
                    onCreate(action);
                  }} className={`rounded-full bg-archive-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-archive-rose-ink disabled:opacity-50 ${focusRing}`}>
                    {isGenerating ? '화보 제작 중…' : openItem.action.kind === 'sample' ? '이 사진으로 만들기' : '이 분위기로 만들기'}
                  </button>
                )}
                <SaveButton item={openItem} saved={saved.has(openItem.id)} toggle={() => toggleSaved(openItem.id)} />
              </div>
            </div>
          </div>
        )}
      </dialog>
    </main>
  );
}
