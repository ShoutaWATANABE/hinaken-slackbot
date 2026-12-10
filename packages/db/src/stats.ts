import type { DailyPlayCount, GameId, Play } from "./repositories/playStatsRepository.js";

export interface GameStats {
  /** 貸付を除いた勝負の数。 */
  plays: number;
  wins: number;
  losses: number;
  draws: number;
  /** wins / plays。勝負がなければ null。 */
  winRate: number | null;
  /** 勝負による増減の合計(貸付は含まない)。 */
  net: number;
  /** 1 回の勝負での最大の勝ち額(勝ちがなければ 0)。 */
  biggestWin: number;
  /** 1 回の勝負での最大の負け額(正の数。負けがなければ 0)。 */
  biggestLoss: number;
  /** 貸付を受けた回数。 */
  grants: number;
}

export interface BalancePoint {
  at: string;
  balance: number;
}

export interface PickStats {
  plays: number;
  wins: number;
}

export interface UserSummary {
  stats: Record<GameId | "total", GameStats>;
  /** 軍資金の推移。先頭は最初の勝負の直前の残高。 */
  balanceHistory: BalancePoint[];
  /** 子として出したチンチロの役(pinzoro / zorome / shigoro / me / menashi / hifumi)の回数。 */
  chinchiroHands: Record<string, number>;
  chohanPicks: { cho: PickStats; han: PickStats };
}

function emptyStats(): GameStats {
  return { plays: 0, wins: 0, losses: 0, draws: 0, winRate: null, net: 0, biggestWin: 0, biggestLoss: 0, grants: 0 };
}

function add(s: GameStats, p: Play): void {
  if (p.outcome === "grant") {
    s.grants++;
    return;
  }
  s.plays++;
  s.net += p.delta;
  if (p.outcome === "win") {
    s.wins++;
    s.biggestWin = Math.max(s.biggestWin, p.delta);
  } else if (p.outcome === "lose") {
    s.losses++;
    s.biggestLoss = Math.max(s.biggestLoss, -p.delta);
  } else {
    s.draws++;
  }
}

/** 1 ユーザーの全履歴(古い順)から成績をまとめる。 */
export function summarizeUser(plays: readonly Play[]): UserSummary {
  const stats = { chohan: emptyStats(), chinchiro: emptyStats(), total: emptyStats() };
  const chinchiroHands: Record<string, number> = {};
  const chohanPicks = { cho: { plays: 0, wins: 0 }, han: { plays: 0, wins: 0 } };
  const balanceHistory: BalancePoint[] = [];

  for (const p of plays) {
    add(stats[p.game], p);
    add(stats.total, p);

    if (balanceHistory.length === 0) {
      balanceHistory.push({ at: p.created_at, balance: p.balance_after - p.delta });
    }
    balanceHistory.push({ at: p.created_at, balance: p.balance_after });

    if (p.outcome === "grant") continue;
    if (p.game === "chinchiro" && p.player_hand) {
      chinchiroHands[p.player_hand] = (chinchiroHands[p.player_hand] ?? 0) + 1;
    }
    if (p.game === "chohan" && p.pick) {
      chohanPicks[p.pick].plays++;
      if (p.outcome === "win") chohanPicks[p.pick].wins++;
    }
  }

  for (const s of Object.values(stats)) {
    s.winRate = s.plays > 0 ? s.wins / s.plays : null;
  }
  return { stats, balanceHistory, chinchiroHands, chohanPicks };
}

/** 日本時間の日付 YYYY-MM-DD。 */
export function jstDate(d: Date): string {
  return new Date(d.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export interface DailySeries {
  date: string;
  chohan: number;
  chinchiro: number;
}

/** today を含む直近 days 日を、勝負のない日も 0 で埋めて古い順に並べる。 */
export function fillDaily(rows: readonly DailyPlayCount[], days: number, today: Date): DailySeries[] {
  const byDate = new Map<string, DailySeries>();
  const series: DailySeries[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = jstDate(new Date(today.getTime() - i * 24 * 60 * 60 * 1000));
    const entry = { date, chohan: 0, chinchiro: 0 };
    byDate.set(date, entry);
    series.push(entry);
  }
  for (const r of rows) {
    const entry = byDate.get(r.date);
    if (entry) entry[r.game] += r.count;
  }
  return series;
}

/** 日本時間の日付 YYYY-MM-DD の 0 時。 */
export function jstStartOfDay(date: string): Date {
  return new Date(`${date}T00:00:00+09:00`);
}
