export function Card({
  children,
  className = '',
  padding = 'p-5',
  gradient = false,
  ...props
}) {
  return (
    <section
      className={`rounded-2xl border transition-all duration-200 ${
        gradient
          ? 'bg-gradient-to-br from-[#F4E7F8]/90 via-[#F2DDDC]/80 to-[#C3C7F4]/70 dark:from-[#30273D]/95 dark:via-[#3A2D49]/90 dark:to-[#292338]/95 border-white/75 dark:border-[#C8A8E9]/20'
          : 'bg-white/80 dark:bg-[#30273D]/90 border-white/80 dark:border-[#C8A8E9]/20'
      } backdrop-blur-md shadow-[0_5px_18px_rgba(91,65,112,0.09)] ${padding} ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

export default Card;
