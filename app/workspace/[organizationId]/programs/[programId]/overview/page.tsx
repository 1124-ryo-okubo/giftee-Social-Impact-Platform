import { Workspace } from "../../../../../../components/demo/workspace.tsx";

export default async function Page({ params }: { params: Promise<{ organizationId: string; programId: string }> }) {
  const { organizationId, programId } = await params;
  return <Workspace organizationId={organizationId} programId={programId} />;
}
