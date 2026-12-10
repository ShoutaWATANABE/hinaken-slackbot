import {
  Button as RACButton,
  composeRenderProps,
  type ButtonProps as RACButtonProps,
} from "react-aria-components";
import { tv, type VariantProps } from "tailwind-variants";
import { LoaderCircle } from "lucide-react";
import { focusRing } from "./styles.js";

export const buttonStyles = tv({
  base: [
    focusRing,
    "inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-colors",
    "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[pending]:cursor-wait",
  ],
  variants: {
    variant: {
      primary: "bg-accent text-accent-fg data-[hovered]:opacity-90",
      secondary: "border border-border bg-surface text-fg data-[hovered]:bg-surface-muted",
      ghost: "text-fg-muted data-[hovered]:bg-surface-muted data-[hovered]:text-fg",
      danger: "bg-danger text-white data-[hovered]:opacity-90 dark:text-zinc-950",
    },
    size: {
      sm: "h-8 px-3 text-[13px]",
      md: "h-9 px-4 max-md:h-11",
      icon: "size-9 max-md:size-11",
    },
  },
  defaultVariants: { variant: "secondary", size: "md" },
});

export interface ButtonProps extends RACButtonProps, VariantProps<typeof buttonStyles> {}

export function Button({ variant, size, className, children, ...props }: ButtonProps) {
  return (
    <RACButton
      {...props}
      className={composeRenderProps(className, (cn) => buttonStyles({ variant, size, className: cn }))}
    >
      {composeRenderProps(children, (c, { isPending }) => (
        <>
          {isPending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {c}
        </>
      ))}
    </RACButton>
  );
}
