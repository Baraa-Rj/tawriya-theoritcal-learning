import Image from "next/image";

/** Admin-only preview of a stored image (any licence status), never optimised or cached. */
export function AdminImage({
  imageKey,
  alt,
  onRemove,
}: {
  imageKey: string;
  alt: string;
  onRemove?: () => void;
}) {
  return (
    <span className="inline-flex flex-col items-center gap-1">
      <Image
        src={`/api/admin/images/${imageKey}`}
        alt={alt}
        width={96}
        height={96}
        unoptimized
        className="h-24 w-auto rounded border border-line bg-white object-contain"
      />
      {onRemove ? (
        <button type="button" onClick={onRemove} className="text-sm text-bad underline">
          إزالة
        </button>
      ) : null}
    </span>
  );
}
