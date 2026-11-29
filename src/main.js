// 1. Imports
import { runWorkflow, engineEvents } from "./engine/runner.js";
import { createStore } from "./state/store.js";
import { createActions } from "./state/actions.js";
import { createCanvas } from "./ui/canvas.js";

// 2. Event listeners (you already have these)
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

// 3. Your workflow object (you already have this)
const workflow = {
  name: "Lead pipeline",
  nodes: [
    {
      id: "n1",
      type: "trigger",
      position: { x: 40, y: 60 },
      config: { data: { score: 40 } },
    },
    {
      id: "n2",
      type: "transform",
      position: { x: 240, y: 60 },
      config: { field: "score", multiplyBy: 2 },
    },
    {
      id: "n3",
      type: "condition",
      position: { x: 440, y: 60 },
      config: { field: "score", gt: 50 },
    },
    {
      id: "n4",
      type: "http",
      position: { x: 640, y: 20 },
      config: { url: "https://api.example.com/crm" },
    },
    {
      id: "n5",
      type: "action",
      position: { x: 840, y: 20 },
      config: { message: "Lead saved" },
    },
  ],
  edges: [
    { id: "e1", from: "n1", to: "n2" },
    { id: "e2", from: "n2", to: "n3" },
    { id: "e3", from: "n3", to: "n4", branch: "true" },
    { id: "e4", from: "n4", to: "n5" },
  ],
};

// 4. NEW: the store and actions
const store = createStore(workflow);
const actions = createActions(store);

createCanvas(document.getElementById("canvas"), store, actions);

/* store.subscribe((wf) =>
  console.log(
    "Store changed. Nodes:",
    wf.nodes.length,
    "Edges:",
    wf.edges.length,
  ),
); */

// runWorkflow(store.getState());
// 5. Run whatever is in the store now
// runWorkflow(store.getState());
