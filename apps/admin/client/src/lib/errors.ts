/** 例外から画面に出すメッセージを取り出す */
export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
