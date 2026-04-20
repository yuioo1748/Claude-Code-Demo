import { Header } from '@/components/layout/header';
import { ScenarioList } from '@/components/scenario-list';

export const dynamic = 'force-dynamic';

export default function MicrojetPage() {
  return (
    <>
      <Header
        title="microjet · 5 場景驗收追蹤"
        subtitle="client:microjet · 總分 100 · Critical：場景 C 數字 100% 正確"
      />
      <main className="flex-1 overflow-y-auto p-5">
        <ScenarioList clientId="microjet" />
      </main>
    </>
  );
}
