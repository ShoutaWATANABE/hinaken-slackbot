import { useEffect, useState } from "react";
import { api, type Channel } from "../api.js";

export default function ChannelsPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [newChannel, setNewChannel] = useState({ channel_id: "", channel_name: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await api.getChannels();
      setChannels(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannel.channel_id || !newChannel.channel_name) return;
    try {
      await api.upsertChannel({ ...newChannel, enabled: true });
      setNewChannel({ channel_id: "", channel_name: "" });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const toggle = async (channel: Channel) => {
    try {
      await api.setChannelEnabled(channel.channel_id, !channel.enabled);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const remove = async (channel: Channel) => {
    if (!confirm(`${channel.channel_name} を削除しますか？`)) return;
    try {
      await api.deleteChannel(channel.channel_id);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">チャンネル管理</h2>
      {error && <p className="text-red-600 mb-4">{error}</p>}
      {loading ? (
        <p>読み込み中...</p>
      ) : (
        <>
          <table className="w-full bg-white shadow rounded">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2">チャンネル</th>
                <th className="text-left p-2">ID</th>
                <th className="text-left p-2">監視状態</th>
                <th className="text-left p-2">操作</th>
              </tr>
            </thead>
            <tbody>
              {channels.map((ch) => (
                <tr key={ch.channel_id} className="border-b">
                  <td className="p-2">#{ch.channel_name}</td>
                  <td className="p-2 text-sm text-gray-500">{ch.channel_id}</td>
                  <td className="p-2">
                    <button
                      onClick={() => toggle(ch)}
                      className={`px-2 py-1 rounded text-sm ${
                        ch.enabled ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {ch.enabled ? "ON" : "OFF"}
                    </button>
                  </td>
                  <td className="p-2">
                    <button onClick={() => remove(ch)} className="text-red-600 text-sm">
                      削除
                    </button>
                  </td>
                </tr>
              ))}
              {channels.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-gray-500">
                    登録されたチャンネルはありません
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <form onSubmit={addChannel} className="mt-6 flex gap-2 items-end">
            <div>
              <label className="block text-sm mb-1">チャンネルID</label>
              <input
                value={newChannel.channel_id}
                onChange={(e) => setNewChannel({ ...newChannel, channel_id: e.target.value })}
                className="border rounded px-2 py-1 w-48"
                placeholder="C123456789"
              />
            </div>
            <div>
              <label className="block text-sm mb-1">チャンネル名</label>
              <input
                value={newChannel.channel_name}
                onChange={(e) => setNewChannel({ ...newChannel, channel_name: e.target.value })}
                className="border rounded px-2 py-1 w-48"
                placeholder="general"
              />
            </div>
            <button type="submit" className="bg-blue-600 text-white px-4 py-1 rounded">
              追加
            </button>
          </form>
        </>
      )}
    </div>
  );
}
