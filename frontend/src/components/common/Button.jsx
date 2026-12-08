export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A8E9] disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary:
      'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] hover:brightness-95 shadow-sm',
    secondary:
      'bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#483957] dark:text-[#F4E7F8] border border-[#C8A8E9]/35 hover:bg-[#F2DDDC] dark:hover:bg-[#493A5E]',
    coral:
      'bg-[#F6BCBA] text-[#483957] hover:brightness-95 shadow-sm',
    ghost:
      'bg-transparent text-[#69577E] dark:text-[#C3B3CD] hover:bg-[#C8A8E9]/15',
    danger:
      'bg-[#F6BCBA]/40 text-[#8F3434] dark:text-[#FFD6D5] border border-[#F6BCBA] hover:bg-[#F6BCBA]/65',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
