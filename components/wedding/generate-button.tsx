'use client';

interface GenerateButtonProps {
  onClick: () => void;
  isLoading: boolean;
  disabled?: boolean;
  label?: string;
  loadingLabel?: string;
}

export function GenerateButton({
  onClick,
  isLoading,
  disabled,
  label = '웨딩 화보 만들기',
  loadingLabel = '웨딩 화보를 만들고 있어요...',
}: GenerateButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={isLoading || disabled}
      className="w-full rounded-sm bg-archive-ink py-4 text-sm font-semibold uppercase tracking-[0.25em] text-white transition-colors hover:bg-archive-rose-ink focus-visible:outline-archive-rose-ink disabled:bg-stone-300 disabled:cursor-not-allowed"
      type="button"
    >
      {isLoading ? (
        <span className="flex items-center justify-center gap-2">
          <LoadingSpinner />
          {loadingLabel}
        </span>
      ) : (
        label
      )}
    </button>
  );
}

function LoadingSpinner() {
  return (
    <svg
      className="h-5 w-5 animate-spin"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}
