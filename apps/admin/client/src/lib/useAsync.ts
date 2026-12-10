import { useCallback, useEffect, useState } from "react";

/**
 * 画面表示時にデータを読み込む。fn は毎回同じ関数を渡すこと(api.getChannels など)。
 * setData は楽観的更新(先に見た目を変え、失敗したら戻す)に使う。
 */
export function useAsync<T>(fn: () => Promise<T>) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setData(await fn());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setLoading(false);
    }
  }, [fn]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, setData, error, loading, reload };
}
