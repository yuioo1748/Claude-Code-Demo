import { notFound } from 'next/navigation';
import { TaskDetail } from '@/components/task-detail';
import { getScenario } from '@/lib/scenarios';

export default async function AddwiiTaskPage(
  props: PageProps<'/clients/addwii/[taskId]'>,
) {
  const { taskId } = await props.params;
  const scenario = getScenario(taskId);
  if (!scenario || scenario.clientId !== 'addwii') notFound();
  return <TaskDetail scenario={scenario} clientLabel="addwii" />;
}
