import { useEffect, useState } from "react";
import { api, type Setting } from "../api.js";

export default function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Setting | null>(null);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");

  const load = async () => {
    try {
      const data = await api.getSettings();
      setSettings(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (key: string, value: string) => {
    try {
      await api.setSetting(key, value);
      setEditing(null);
      setNewKey("");
      setNewValue("");
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">設定</h2>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {loading ? (
        <p>読み込み中...</p>
      ) : (
        <>
          <table className="w-full bg-white shadow rounded">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2">キー</th>
                <th className="text-left p-2">値</th>
                <th className="text-left p-2">操作</th>
              </tr>
            </thead>
            <tbody>
              {settings.map((s) => (
                <tr key={s.key} className="border-b">
                  <td className="p-2">{s.key}</td>
                  <td className="p-2">{s.value}</td>
                  <td className="p-2">
                    <button
                      onClick={() => setEditing(s)}
                      className="text-blue-600 text-sm"
                    >
                      編集
                    </button>
                  </td>
                </tr>
              ))}
              {settings.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-gray-500">
                    設定はありません
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save(editing.key, newValue);
              }}
              className="mt-6 flex gap-2 items-end"
            >
              <div>
                <label className="block text-sm mb-1">値</label>
                <input
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  className="border rounded px-2 py-1 w-64"
                  defaultValue={editing.value}
                />
              </div>
              <button type="submit" className="bg-blue-600 text-white px-4 py-1 rounded">
                保存
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-1 rounded border"
              >
                キャンセル
              </button>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newKey && newValue) save(newKey, newValue);
              }}
              className="mt-6 flex gap-2 items-end"
            >
              <div>
                <label className="block text-sm mb-1">キー</label>
                <input
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  className="border rounded px-2 py-1 w-48"
                />
              </div>
              <div>
                <label className="block text-sm mb-1">値</label>
                <input
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  className="border rounded px-2 py-1 w-48"
                />
              </div>
              <button type="submit" className="bg-blue-600 text-white px-4 py-1 rounded">
                追加
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
