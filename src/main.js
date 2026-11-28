import { runWorkflow } from "./engine/runner.js";

const workflow = {
  name: "Lead pipeline",
  nodes: [
    { id: "n1", type: "trigger", config: { data: { score: 40 } } },
    { id: "n2", type: "transform", config: { field: "score", multiplyBy: 2 } },
    { id: "n3", type: "condition", config: { field: "score", gt: 50 } },
    {
      id: "n4",
      type: "http",
      config: { url: "https://api.example.com/crm", shouldFail: true },
    },
    { id: "n5", type: "action", config: { message: "Lead saved" } },
  ],
  edges: [
    { id: "e1", from: "n1", to: "n2" },
    { id: "e2", from: "n2", to: "n3" },
    { id: "e3", from: "n3", to: "n4", branch: "true" },
    { id: "e4", from: "n4", to: "n5" },
  ],
};

runWorkflow(workflow);
