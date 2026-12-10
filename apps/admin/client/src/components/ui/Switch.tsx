import { Switch as RACSwitch, composeRenderProps, type SwitchProps } from "react-aria-components";
import { twMerge } from "tailwind-merge";

/** ON / OFF の切り替え。ラベルを表示しないときは aria-label を必ず渡す */
export function Switch({ className, children, ...props }: SwitchProps) {
  return (
    <RACSwitch
      {...props}
      className={composeRenderProps(className, (cn) =>
        twMerge(
          "group inline-flex cursor-pointer items-center gap-2 text-fg data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
          cn,
        ),
      )}
    >
      {composeRenderProps(children, (c) => (
        <>
          <span
            aria-hidden
            className="flex h-5 w-9 shrink-0 items-center rounded-full bg-zinc-300 px-0.5 ring-offset-2 ring-offset-bg transition-colors group-data-[focus-visible]:ring-2 group-data-[focus-visible]:ring-accent group-data-[selected]:bg-accent dark:bg-zinc-700"
          >
            <span className="size-4 rounded-full bg-white shadow-sm transition-transform group-data-[selected]:translate-x-4" />
          </span>
          {c}
        </>
      ))}
    </RACSwitch>
  );
}
