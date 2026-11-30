import Image from 'next/image';

export function BrandLogo({
  variant = 'mark',
  size = 'md',
  priority = false,
}: {
  variant?: 'mark' | 'full';
  size?: 'sm' | 'md' | 'lg';
  priority?: boolean;
}) {
  if (variant === 'full') {
    const heightClass =
      size === 'lg' ? 'h-12 sm:h-14' : size === 'sm' ? 'h-8' : 'h-10 sm:h-11';
    return (
      <span className="inline-flex items-center justify-center rounded-2xl bg-white border border-black/[0.08] px-3.5 py-2 shadow-xs">
        <Image
          src="/logo-rsj.png"
          alt="Logo Rumah Sakit Jiwa"
          width={991}
          height={351}
          priority={priority}
          className={`${heightClass} w-auto object-contain`}
        />
      </span>
    );
  }

  const boxClass =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg p-1'
      : size === 'lg'
      ? 'w-11 h-11 rounded-2xl p-1.5'
      : 'w-8 h-8 rounded-xl p-1';
  const px = size === 'sm' ? 28 : size === 'lg' ? 44 : 32;

  return (
    <span
      className={`inline-flex items-center justify-center bg-white border border-black/[0.08] shadow-xs shrink-0 overflow-hidden ${boxClass}`}
    >
      <Image
        src="/logo-rsj-mark.png"
        alt="Logo RSJ"
        width={px}
        height={px}
        priority={priority}
        className="w-full h-full object-contain"
      />
    </span>
  );
}
