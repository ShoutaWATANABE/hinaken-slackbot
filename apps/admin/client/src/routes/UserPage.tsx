import { useCallback, useState, type ReactNode } from "react";
import { ToggleButton, ToggleButtonGroup } from "react-aria-components";
import { Dices } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { api, type GameId, type GameStats, type UserPageData } from "../api.js";
import { useAsync } from "../lib/useAsync.js";
import { GAME_LABELS, HAND_LABELS, formatBalance, formatPercent } from "../lib/format.js";
import { BalanceChart } from "../components/charts.js";
import { Delta, PlayList } from "../components/PlayParts.js";
import { Avatar, Card, EmptyState, ErrorState, PageHeader, Section, Skeleton } from "../components/ui/Display.js";
import { focusRing } from "../components/ui/styles.js";

export default function UserPage({ userId }: { userId: string }) {
  const load = useCallback(() => api.getUser(userId), [userId]);
  const { data, error, loading, reload } = useAsync(load);

  if (loading) return <UserSkeleton />;
  if (error || !data) {
    return (
      <>
        <PageHeader title="個人ページ" />
        <ErrorState message={error?.message ?? "データがありません"} onRetry={reload} />
      </>
    );
  }
  return <UserBody data={data} />;
}

function UserBody({ data }: { data: UserPageData }) {
  const { profile, summary, history } = data;
  const played = summary.stats.total.plays + summary.stats.total.grants > 0;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center gap-4">
        <Avatar src={profile.avatar_url} name={profile.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight">{profile.name ?? "(不明)"}</h1>
          <p className="font-mono text-xs text-fg-muted">{profile.user_id}</p>
        </div>
        <dl className="flex gap-6 text-right">
          <div>
            <dt className="text-[13px] text-fg-muted">軍資金</dt>
            <dd className="text-2xl font-semibold tabular-nums tracking-tight">{formatBalance(profile.balance)}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-fg-muted">長者番付</dt>
            <dd className="text-2xl font-semibold tabular-nums tracking-tight">
              {profile.rank === null ? (
                "—"
              ) : (
                <>
                  {profile.rank}
                  <span className="text-sm font-normal text-fg-muted"> 位 / {profile.totalUsers} 人</span>
                </>
              )}
            </dd>
          </div>
        </dl>
      </header>

      {!played ? (
        <EmptyState icon={Dices} title="まだ遊んでいません" description="丁半かチンチロで遊ぶと、ここに成績が出ます" />
      ) : (
        <>
          <StatsTable stats={summary.stats} />

          <Section title="軍資金の推移" note="横軸は勝負の回数。貸付で増えた回も含みます">
            <div className="p-4">
              <BalanceChart points={summary.balanceHistory} initial={profile.initialBalance} />
            </div>
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="チンチロで出した役" note="親の役で決着して振らなかった回は含みません">
              <HandBars hands={summary.chinchiroHands} />
            </Section>
            <Section title="丁半の張り方">
              <PickSplit picks={summary.chohanPicks} />
            </Section>
          </div>

          <HistorySection history={history} />
        </>
      )}
    </div>
  );
}

const STAT_COLUMNS: { key: GameId | "total"; label: string }[] = [
  { key: "total", label: "合計" },
  { key: "chohan", label: GAME_LABELS.chohan },
  { key: "chinchiro", label: GAME_LABELS.chinchiro },
];

const STAT_ROWS: { label: string; render: (s: GameStats) => ReactNode }[] = [
  { label: "勝負", render: (s) => `${s.plays} 回` },
  { label: "勝ち / 負け / 引き分け", render: (s) => `${s.wins} / ${s.losses} / ${s.draws}` },
  { label: "勝率", render: (s) => formatPercent(s.winRate) },
  { label: "通算の増減", render: (s) => <Delta value={s.net} /> },
  { label: "1 回の最大の勝ち", render: (s) => formatBalance(s.biggestWin) },
  { label: "1 回の最大の負け", render: (s) => formatBalance(s.biggestLoss) },
  { label: "貸付", render: (s) => `${s.grants} 回` },
];

/** ゲーム別の成績(行が項目、列がゲーム) */
function StatsTable({ stats }: { stats: UserPageData["summary"]["stats"] }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-left">
        <caption className="sr-only">ゲーム別の成績</caption>
        <thead className="border-b border-border bg-surface-muted/60 text-xs text-fg-muted">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-medium">
              成績
            </th>
            {STAT_COLUMNS.map((c) => (
              <th key={c.key} scope="col" className="px-4 py-2.5 text-right font-medium">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {STAT_ROWS.map((r) => (
            <tr key={r.label} className="border-b border-border last:border-0">
              <th scope="row" className="whitespace-nowrap px-4 py-2 font-normal text-fg-muted">
                {r.label}
              </th>
              {STAT_COLUMNS.map((c) => (
                <td
                  key={c.key}
                  className={twMerge("px-4 py-2 text-right tabular-nums", c.key === "total" && "font-medium")}
                >
                  {r.render(stats[c.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/** 役ごとの回数(1 系列なので単色の横棒。数は棒の横に直接書く) */
function HandBars({ hands }: { hands: Record<string, number> }) {
  const total = Object.values(hands).reduce((a, b) => a + b, 0);
  if (total === 0) return <p className="px-4 py-6 text-center text-fg-muted">まだ役が出ていません</p>;
  const max = Math.max(...Object.values(hands));
  return (
    <ul className="flex flex-col gap-2 p-4">
      {HAND_LABELS.map(([kind, label]) => {
        const count = hands[kind] ?? 0;
        return (
          <li key={kind} className="grid grid-cols-[4.5rem_1fr_4.5rem] items-center gap-3 text-[13px]">
            <span className="text-fg-muted">{label}</span>
            <span className="h-3 rounded-r-[4px] bg-surface-muted">
              <span
                className="block h-full rounded-r-[4px] bg-series-chinchiro"
                style={{ width: `${(count / max) * 100}%` }}
              />
            </span>
            <span className="text-right tabular-nums">
              {count} 回<span className="ml-1 text-xs text-fg-muted">{formatPercent(count / total)}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** 丁と半、それぞれ何回張って何回勝ったか */
function PickSplit({ picks }: { picks: UserPageData["summary"]["chohanPicks"] }) {
  const total = picks.cho.plays + picks.han.plays;
  if (total === 0) return <p className="px-4 py-6 text-center text-fg-muted">まだ丁半で遊んでいません</p>;
  return (
    <dl className="grid grid-cols-2 divide-x divide-border">
      {(
        [
          ["cho", "丁(偶数)"],
          ["han", "半(奇数)"],
        ] as const
      ).map(([key, label]) => {
        const p = picks[key];
        return (
          <div key={key} className="px-4 py-4 text-center">
            <dt className="text-[13px] text-fg-muted">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">
              {p.plays} 回<span className="ml-1 text-sm font-normal text-fg-muted">({formatPercent(p.plays / total)})</span>
            </dd>
            <dd className="text-xs text-fg-muted">勝率 {formatPercent(p.plays > 0 ? p.wins / p.plays : null)}</dd>
          </div>
        );
      })}
    </dl>
  );
}

type HistoryFilter = "all" | GameId;
const FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: "all", label: "すべて" },
  { id: "chohan", label: GAME_LABELS.chohan },
  { id: "chinchiro", label: GAME_LABELS.chinchiro },
];

function HistorySection({ history }: { history: UserPageData["history"] }) {
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const shown = filter === "all" ? history : history.filter((p) => p.game === filter);

  return (
    <Section
      title="対戦履歴"
      note={`新しい順に最大 ${history.length} 件`}
      action={
        <ToggleButtonGroup
          aria-label="ゲームで絞り込む"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[filter]}
          onSelectionChange={(keys) => {
            const [next] = keys;
            if (next === "all" || next === "chohan" || next === "chinchiro") setFilter(next);
          }}
          className="flex gap-0.5 rounded-control bg-surface-muted p-0.5"
        >
          {FILTERS.map((f) => (
            <ToggleButton
              key={f.id}
              id={f.id}
              className={`${focusRing} h-7 cursor-pointer rounded-[4px] px-2.5 text-[13px] text-fg-muted transition-colors data-[hovered]:text-fg data-[selected]:bg-surface data-[selected]:text-fg data-[selected]:shadow-sm max-md:h-9`}
            >
              {f.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      }
    >
      {shown.length === 0 ? (
        <p className="px-4 py-6 text-center text-fg-muted">この条件の勝負はありません</p>
      ) : (
        <PlayList plays={shown} showUser={false} />
      )}
    </Section>
  );
}

function UserSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <span className="sr-only">読み込み中</span>
      <div className="flex items-center gap-4">
        <Skeleton className="size-12 rounded-full" />
        <Skeleton className="h-6 w-48" />
      </div>
      <Skeleton className="h-64 rounded-card" />
      <Skeleton className="h-72 rounded-card" />
    </div>
  );
}
