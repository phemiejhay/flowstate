import { runWorkflow, engineEvents } from "./engine/runner.js";

engineEvents.on("run:start", ({ workflow }) =>
  console.log(`Run started: ${workflow.name}`),
);
engineEvents.on("node:start", ({ node }) =>
  console.log(`▶ ${node.id} (${node.type})`),
);
engineEvents.on("node:success", ({ node, branch }) =>
  console.log(`✔ ${node.id} -> ${branch}`),
);
engineEvents.on("node:error", ({ node, error }) =>
  console.error(`✖ ${node.id} failed: ${error.message}`),
);
engineEvents.on("run:end", () => console.log("Run finished"));
engineEvents.on("run:invalid", ({ errors }) => {
  console.error("Invalid workflow:");
  errors.forEach((e) => console.error(" - " + e));
});

const workflow = {
  name: "Lead pipeline",
  nodes: [
    { id: "n1", type: "trigger", config: { data: { score: 40 } } },
    { id: "n2", type: "transform", config: { field: "score", multiplyBy: 2 } },
    { id: "n3", type: "condition", config: { field: "score", gt: 50 } },
    {
      id: "n4",
      type: "http",
      config: { url: "https://api.example.com/crm", shouldFail: false },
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
