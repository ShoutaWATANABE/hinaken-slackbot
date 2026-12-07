import { useEffect, useState } from "react";
import { api, type Method } from "../api.js";

export default function MethodsPage() {
  const [methods, setMethods] = useState<Method[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await api.getMethods();
      setMethods(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (method: Method) => {
    try {
      await api.setMethodEnabled(method.method_id, !method.enabled);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">メソッド管理</h2>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {loading ? (
        <p>読み込み中...</p>
      ) : (
        <table className="w-full bg-white shadow rounded">
          <thead>
            <tr className="border-b">
              <th className="text-left p-2">メソッド</th>
              <th className="text-left p-2">状態</th>
            </tr>
          </thead>
          <tbody>
            {methods.map((m) => (
              <tr key={m.method_id} className="border-b">
                <td className="p-2">{m.label}</td>
                <td className="p-2">
                  <button
                    onClick={() => toggle(m)}
                    className={`px-2 py-1 rounded text-sm ${
                      m.enabled ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {m.enabled ? "ON" : "OFF"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
