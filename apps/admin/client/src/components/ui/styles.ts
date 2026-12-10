/** キーボード操作のときだけ出すフォーカスリング(React Aria の data-focus-visible を使う) */
export const focusRing =
  "outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-accent data-[focus-visible]:ring-offset-2 data-[focus-visible]:ring-offset-bg";

/** 例外から画面に出すメッセージを取り出す */
export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
