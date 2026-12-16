/** The clickable prototype on sample data: picks the agent or office app from the URL. */

import { useEffect } from "react";
import { navigate, useLocation } from "../app/router.tsx";
import { AgentApp } from "../agent/AgentApp.tsx";
import { OfficeApp } from "../office/OfficeApp.tsx";

export function PrototypeApp() {
  const { path } = useLocation();
  const office = path === "/ui/office" || path.startsWith("/ui/office/");
  const agent = path === "/ui/agent" || path.startsWith("/ui/agent/");
  useEffect(() => { if (!office && !agent) navigate("/ui/agent", { replace: true }); }, [office, agent]);
  if (office) return <OfficeApp />;
  return <AgentApp />;
}
