import { SiteFrame } from "@/components/masar/SiteFrame";
import AssistantWorkspace from "@/components/masar/AssistantWorkspace";
import "@/styles/assistant.css";

export default function Assistant() {
  return (
    <SiteFrame active="assistant">
      <AssistantWorkspace />
    </SiteFrame>
  );
}
