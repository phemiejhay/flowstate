import { runWorkflow } from "./engine/runner.js";

const workflow = {
  name: "Lead check",
  nodes: [
    { id: "n1", type: "trigger", config: { data: { score: 20 } } },
    { id: "n2", type: "condition", config: { field: "score", gt: 50 } },
    { id: "n3", type: "delay", config: { ms: 1500 } },
    {
      id: "n4",
      type: "action",
      config: { message: "Send email to qualified lead" },
    },
    { id: "n5", type: "action", config: { message: "Ignore lead" } },
  ],
  edges: [
    { id: "e1", from: "n1", to: "n2" },
    { id: "e2", from: "n2", to: "n3", branch: "true" },
    { id: "e3", from: "n3", to: "n4" },
    { id: "e4", from: "n2", to: "n5", branch: "false" },
  ],
};

runWorkflow(workflow);
