import { Header } from '@/components/layout/header';
import { ScenarioList } from '@/components/scenario-list';

export const dynamic = 'force-dynamic';

export default function AddwiiPage() {
  return (
    <>
      <Header
        title="addwii · 5 題驗收追蹤"
        subtitle="client:addwii · 總分 100 · Critical：#5 PII 零外洩"
      />
      <main className="flex-1 overflow-y-auto p-5">
        <ScenarioList clientId="addwii" />
      </main>
    </>
  );
}
