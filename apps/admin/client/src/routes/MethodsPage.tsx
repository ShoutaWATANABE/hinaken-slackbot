import { Sparkles } from "lucide-react";
import { api, type Method } from "../api.js";
import { useAsync } from "../lib/useAsync.js";
import { Button } from "../components/ui/Button.js";
import { EmptyState, ErrorState, PageHeader, TableSkeleton } from "../components/ui/Display.js";
import { Switch } from "../components/ui/Switch.js";
import { Cell, Column, Row, Table, TableBody, TableHeader } from "../components/ui/Table.js";
import { toast } from "../components/ui/Toast.js";
import { errorMessage } from "../components/ui/styles.js";

export default function MethodsPage() {
  const { data: methods, setData, error, loading, reload } = useAsync(api.getMethods);

  // 先に見た目を切り替え、失敗したら元に戻す
  const toggle = async (method: Method, enabled: boolean) => {
    const apply = (value: boolean) =>
      setData((prev) => prev?.map((m) => (m.method_id === method.method_id ? { ...m, enabled: value } : m)));
    apply(enabled);
    try {
      await api.setMethodEnabled(method.method_id, enabled);
    } catch (e) {
      apply(!enabled);
      toast.error("状態を変更できませんでした", errorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="メソッド" description="ボットが使うメソッドの ON / OFF を切り替えます" />

      {loading ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState message={error.message} onRetry={<Button onPress={reload}>再読み込み</Button>} />
      ) : !methods || methods.length === 0 ? (
        <div className="rounded-card border border-dashed border-border">
          <EmptyState icon={Sparkles} title="メソッドがありません" />
        </div>
      ) : (
        <Table aria-label="メソッド一覧">
          <TableHeader>
            <Column isRowHeader>メソッド</Column>
            <Column className="w-px">状態</Column>
          </TableHeader>
          <TableBody items={methods}>
            {(m) => (
              <Row id={m.method_id}>
                <Cell className="font-medium">{m.label}</Cell>
                <Cell>
                  <Switch
                    isSelected={m.enabled}
                    onChange={(enabled) => void toggle(m, enabled)}
                    aria-label={`${m.label} を有効にする`}
                  >
                    <span className="w-7 text-[13px] text-fg-muted">{m.enabled ? "ON" : "OFF"}</span>
                  </Switch>
                </Cell>
              </Row>
            )}
          </TableBody>
        </Table>
      )}
    </>
  );
}
