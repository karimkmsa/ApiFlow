import { Suspense } from 'react';
import { WorkspaceDetailClient } from './WorkspaceDetailClient';

interface WorkspaceDetailPageProps {
  params: Promise<{ workspaceId: string }>;
}

async function WorkspaceContent({ params }: WorkspaceDetailPageProps) {
  const resolvedParams = await params;
  return <WorkspaceDetailClient workspaceId={resolvedParams.workspaceId} />;
}

export default function WorkspaceDetailPage({ params }: WorkspaceDetailPageProps) {
  return (
    <Suspense fallback={<div>Loading workspace...</div>}>
      <WorkspaceContent params={params} />
    </Suspense>
  );
}
