import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-blue-200 bg-blue-50 text-[#2563EB]',
        secondary: 'border-[#E2E8F0] bg-slate-100 text-[#0F172A]',
        success: 'border-emerald-200 bg-emerald-50 text-[#16A34A]',
        warning: 'border-amber-200 bg-amber-50 text-amber-700',
        destructive: 'border-red-200 bg-red-50 text-[#DC2626]',
        outline: 'border-[#E2E8F0] bg-white text-slate-700',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge };
