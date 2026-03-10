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
        className="w-32 h-32 object-cover rounded-lg border-2 border-neutral-200"
      />
      <button
        onClick={onRemove}
        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
        type="button"
      >
        <XIcon className="w-4 h-4" />
      </button>
    </div>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}
