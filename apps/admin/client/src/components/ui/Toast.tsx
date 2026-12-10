import {
  Button as RACButton,
  Text,
  UNSTABLE_Toast as RACToast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastQueue as ToastQueue,
  UNSTABLE_ToastRegion as ToastRegion,
} from "react-aria-components";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { focusRing } from "./styles.js";

interface ToastData {
  title: string;
  description?: string;
  tone: "success" | "error";
}

const queue = new ToastQueue<ToastData>({ maxVisibleToasts: 3 });

/** 画面のどこからでも呼べる通知 */
export const toast = {
  success: (title: string, description?: string) =>
    queue.add({ title, description, tone: "success" }, { timeout: 5000 }),
  error: (title: string, description?: string) =>
    queue.add({ title, description, tone: "error" }, { timeout: 10000 }),
};

/** 通知の表示領域。App に 1 つだけ置く */
export function Toaster() {
  return (
    <ToastRegion
      queue={queue}
      className="fixed right-4 bottom-4 z-[60] flex flex-col-reverse gap-2 outline-none max-md:left-4"
    >
      {({ toast: t }) => (
        <RACToast
          toast={t}
          className="flex w-80 items-start gap-3 rounded-card border border-border bg-surface p-3 shadow-lg outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-accent max-md:w-full"
        >
          {t.content.tone === "success" ? (
            <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          ) : (
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
          )}
          <ToastContent className="min-w-0 flex-1">
            <Text slot="title" className="block font-medium text-fg">
              {t.content.title}
            </Text>
            {t.content.description && (
              <Text slot="description" className="block break-words text-[13px] text-fg-muted">
                {t.content.description}
              </Text>
            )}
          </ToastContent>
          <RACButton
            slot="close"
            aria-label="閉じる"
            className={`${focusRing} -m-1 cursor-pointer rounded-control p-1 text-fg-muted data-[hovered]:bg-surface-muted data-[hovered]:text-fg`}
          >
            <X aria-hidden className="size-4" />
          </RACButton>
        </RACToast>
      )}
    </ToastRegion>
  );
}
