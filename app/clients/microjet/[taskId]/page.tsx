import { notFound } from 'next/navigation';
import { TaskDetail } from '@/components/task-detail';
import { getScenario } from '@/lib/scenarios';

export default async function MicrojetTaskPage(
  props: PageProps<'/clients/microjet/[taskId]'>,
) {
  const { taskId } = await props.params;
  const scenario = getScenario(taskId);
  if (!scenario || scenario.clientId !== 'microjet') notFound();
  return <TaskDetail scenario={scenario} clientLabel="microjet" />;
}
