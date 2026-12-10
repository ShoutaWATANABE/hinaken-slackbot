import { useEffect, useState } from "react";
import { Navigate, Routes, Route } from "react-router-dom";
import { api, type Me } from "./api.js";
import { AppShell } from "./components/AppShell.js";
import { Toaster } from "./components/ui/Toast.js";
import ChannelsPage from "./routes/ChannelsPage.js";
import MethodsPage from "./routes/MethodsPage.js";
import RankingPage from "./routes/RankingPage.js";
import SettingsPage from "./routes/SettingsPage.js";

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    api.getMe().then((r) => setMe(r.user)).catch(() => {});
  }, []);

  return (
    <>
      <AppShell me={me}>
        <Routes>
          <Route path="/" element={<Navigate to="/channels" replace />} />
          <Route path="/channels" element={<ChannelsPage />} />
          <Route path="/methods" element={<MethodsPage />} />
          <Route path="/ranking" element={<RankingPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </AppShell>
      <Toaster />
    </>
  );
}
