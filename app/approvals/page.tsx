import { Header } from '@/components/layout/header';
import { ApprovalPanel } from '@/components/approval-panel';
import { listApprovals } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function ApprovalsPage() {
  const approvals = listApprovals();
  const critical = approvals.filter((a) => a.risk === 'critical').length;

  return (
    <>
      <Header
        title="核准中心 · Approval Center"
        subtitle={`${approvals.length} pending · ${critical} critical · human-in-the-loop`}
      />
      <main className="flex-1 overflow-y-auto p-5">
        <div className="max-w-3xl">
          <ApprovalPanel approvals={approvals} />
        </div>
      </main>
    </>
  );
}
