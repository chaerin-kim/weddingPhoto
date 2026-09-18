'use client';

interface FilePreviewProps {
  imageUrl: string;
  onRemove: () => void;
  alt?: string;
}

export function FilePreview({ imageUrl, onRemove, alt = 'Preview' }: FilePreviewProps) {
  return (
    <div className="relative inline-block">
      <img
        src={imageUrl}
        alt={alt}
        className="h-36 w-36 rounded-sm border border-black/10 object-cover"
      />
      <button
        onClick={onRemove}
        className="absolute -right-2 -top-2 rounded-full bg-black p-1.5 text-white shadow transition-colors hover:bg-wine-800"
        type="button"
        aria-label="이미지 삭제"
      >
        <XIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}
