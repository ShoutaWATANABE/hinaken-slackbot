import {
  FieldError,
  Input,
  Label,
  Text,
  TextField as RACTextField,
  composeRenderProps,
  type TextFieldProps as RACTextFieldProps,
} from "react-aria-components";
import { twMerge } from "tailwind-merge";

export const inputStyles =
  "h-9 w-full rounded-control border border-border bg-surface px-3 text-fg outline-none transition-colors placeholder:text-fg-muted/70 data-[focused]:border-accent data-[focused]:ring-2 data-[focused]:ring-accent/20 data-[invalid]:border-danger max-md:h-11";

export interface TextFieldProps extends RACTextFieldProps {
  label: string;
  description?: string;
  placeholder?: string;
  /** 等幅フォントで表示する(ID の入力など) */
  mono?: boolean;
}

export function TextField({ label, description, placeholder, mono, className, ...props }: TextFieldProps) {
  return (
    <RACTextField
      {...props}
      className={composeRenderProps(className, (cn) => twMerge("flex flex-col gap-1.5", cn))}
    >
      <Label className="text-[13px] font-medium text-fg">{label}</Label>
      <Input placeholder={placeholder} className={twMerge(inputStyles, mono && "font-mono")} />
      {description && (
        <Text slot="description" className="text-xs text-fg-muted">
          {description}
        </Text>
      )}
      <FieldError className="text-xs text-danger" />
    </RACTextField>
  );
}
