'use client';

interface PromptInputProps {
  value: string;
  onChange: (value: string) => void;
}

export function PromptInput({ value, onChange }: PromptInputProps) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-neutral-900 mb-2">원하는 연출</h3>
      <p className="text-sm text-neutral-600 mb-4">
        원하는 스타일이나 분위기를 자유롭게 입력하세요
      </p>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="예: 디지털 카메라를 서로 들고 마주보게 해줘&#10;예: 한옥 웨딩 촬영 느낌으로 바꿔줘&#10;예: 필름 카메라 감성으로 바꿔줘"
        className="w-full h-32 px-4 py-3 border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent resize-none text-sm"
      />
    </div>
  );
}
