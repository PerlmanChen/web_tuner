// 來源：https://ui.shadcn.com/r/styles/new-york-v4/button.json（MIT），取得日期 2027-01-01。
// 修改：只保留用到的 variant 與 size；尺寸改為至少 44 px 的觸控目標（h-tap、size-tap）。
import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: 'bg-primary font-semibold text-primary-foreground hover:bg-primary/90',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
      },
      size: {
        default: 'h-tap px-4',
        icon: 'size-tap',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)
