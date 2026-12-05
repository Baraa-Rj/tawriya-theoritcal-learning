import Image from "next/image";

/** An image served through the licence-gated image route. */
export function QuestionImage({
  imageKey,
  alt,
  size = 240,
}: {
  imageKey: string;
  alt: string;
  size?: number;
}) {
  return (
    <Image
      src={`/api/images/${imageKey}`}
      alt={alt}
      width={size}
      height={size}
      className="h-auto max-h-56 w-auto max-w-full rounded-md border border-line bg-white object-contain"
    />
  );
}
