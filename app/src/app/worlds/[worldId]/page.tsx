import { QuestRunnerClient } from '@/components/quest/QuestRunnerClient';

export default async function WorldPage({
  params,
}: {
  params: Promise<{ worldId: string }>;
}) {
  const { worldId } = await params;
  const parsed = Number(worldId);
  return <QuestRunnerClient worldId={Number.isFinite(parsed) ? parsed : 0} />;
}
