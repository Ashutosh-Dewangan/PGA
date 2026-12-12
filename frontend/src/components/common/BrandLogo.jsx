export function BrandLogo({
  variant = 'icon',
  alt = 'PGA (PGuidesA)',
  className = '',
  decorative = false,
}) {
  const src =
    variant === 'full'
      ? '/brand/pga-logo-full.png'
      : '/brand/pga-logo-icon.png';

  return (
    <img
      src={src}
      alt={decorative ? '' : alt}
      aria-hidden={decorative ? 'true' : undefined}
      decoding="async"
      className={`block object-contain select-none ${className}`}
    />
  );
}

export default BrandLogo;
