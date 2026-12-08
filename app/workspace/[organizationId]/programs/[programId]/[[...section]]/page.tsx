import { Workspace } from "../../../../../../components/demo/workspace.tsx";

export default async function Page({ params }: { params: Promise<{ organizationId: string; programId: string; section?: string[] }> }) {
  const { organizationId, programId, section } = await params;
  return <Workspace organizationId={organizationId} programId={programId} section={section ?? []} />;
}
