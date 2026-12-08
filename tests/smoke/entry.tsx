import { createRoot } from "react-dom/client";
import { createElement } from "react";
import { Workspace } from "/home/claude/giftee-social-impact-platform/components/demo/workspace.tsx";
const q = new URLSearchParams(location.search);
createRoot(document.getElementById("root")!).render(createElement(Workspace, { organizationId: q.get("org")!, programId: q.get("prog")!, section: (q.get("s") ?? "").split("/").filter(Boolean) }));
