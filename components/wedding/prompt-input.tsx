'use client';

interface PromptInputProps {
  value: string;
  onChange: (value: string) => void;
  step?: string;
}

export function PromptInput({ value, onChange, step = 'STEP 04' }: PromptInputProps) {
  return (
    <div className="rounded-sm border border-black/10 bg-white p-7 sm:p-8">
      <div className="mb-1 flex items-center gap-3">
        <span className="font-display text-xs tracking-[0.2em] text-wine-700">{step}</span>
        <h3 className="font-display text-lg font-semibold text-stone-900">
          원하는 연출
          <span className="ml-2 text-xs font-normal tracking-wide text-stone-400">선택</span>
        </h3>
      </div>
      <p className="mb-5 text-sm text-stone-500">
        원하는 스타일이나 분위기를 자유롭게 입력하세요
      </p>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="예: 디지털 카메라를 서로 들고 마주보게 해줘&#10;예: 한옥 웨딩 촬영 느낌으로 바꿔줘&#10;예: 필름 카메라 감성으로 바꿔줘"
        className="h-32 w-full resize-none rounded-sm border border-wine-200 bg-wine-50/30 px-4 py-3 text-sm text-stone-700 placeholder:text-stone-400 focus:border-black focus:bg-white focus:outline-none focus:ring-1 focus:ring-black"
      />
    </div>
  );
}
