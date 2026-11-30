// 1. Imports
import { runWorkflow, engineEvents } from "./engine/runner.js";
import { createStore } from "./state/store.js";
import { createActions } from "./state/actions.js";
import { createCanvas } from "./ui/canvas.js";
import { createLogs } from "./ui/logs.js";
import { createPanel } from "./ui/panel.js";
import { createHistory } from "./state/history.js";
import { saveWorkflow, loadWorkflow } from "./utils/storage.js";
import { nodeDefaults } from "./engine/defaults.js";
import { createId } from "./utils/id.js";

// 2. Event listeners (you already have these)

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
      config: { url: "https://api.example.com/crm", shouldFail: false },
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
const store = createStore(loadWorkflow() ?? workflow);
const actions = createActions(store);
const history = createHistory(store);
store.subscribe((wf) => saveWorkflow(wf));

const canvas = createCanvas(document.getElementById("canvas"), store, actions);
canvas.onDragStart(() => history.beginBatch());
canvas.onDragEnd(() => history.endBatch());

document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  if (e.key === "z") {
    e.preventDefault();
    history.undo();
  }
  if (e.key === "y") {
    e.preventDefault();
    history.redo();
  }
});
const logs = createLogs(document.getElementById("logs"));
const panel = createPanel(document.getElementById("panel"), store, actions);
panel.onEditStart(() => history.beginBatch());
panel.onEditEnd(() => history.endBatch());
canvas.onSelect((id) => panel.show(id));
canvas.onConnect((from, to, branch) => {
  const edges = store.getState().edges;
  const duplicate = edges.some(
    (e) => e.from === from && e.to === to && (e.branch ?? "default") === branch,
  );
  if (duplicate) return;

  actions.addEdge({
    id: createId(
      "e",
      edges.map((e) => e.id),
    ),
    from,
    to,
    branch,
  });
});

engineEvents.on("run:start", ({ workflow }) => {
  canvas.clearStatuses();
  logs.add(`Run started: ${workflow.name}`);
});
engineEvents.on("node:start", ({ node }) => {
  canvas.setStatus(node.id, "running");
  logs.add(`▶ ${node.id} (${node.type})`);
});
engineEvents.on("node:success", ({ node, branch }) => {
  canvas.setStatus(node.id, "success");
  logs.add(`✔ ${node.id} -> ${branch}`, "success");
});
engineEvents.on("node:error", ({ node, error }) => {
  canvas.setStatus(node.id, "error");
  logs.add(`✖ ${node.id} failed: ${error.message}`, "error");
});
engineEvents.on("run:end", () => logs.add("Run finished"));
engineEvents.on("run:invalid", ({ errors }) => {
  logs.add("Invalid workflow:", "error");
  errors.forEach((e) => logs.add(" - " + e, "error"));
});

document.getElementById("run-btn").addEventListener("click", () => {
  runWorkflow(store.getState(), { stepDelay: 400 });
});

document.getElementById("clear-btn").addEventListener("click", () => {
  logs.clear();
  canvas.clearStatuses();
});

document.getElementById("reset-btn").addEventListener("click", () => {
  localStorage.removeItem("flowstate:workflow");
  location.reload();
});

document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const key = e.key.toLowerCase();
  if (key === "z" && !e.shiftKey) {
    e.preventDefault();
    document.activeElement?.blur();
    history.undo();
  }
  if (key === "y" || (key === "z" && e.shiftKey)) {
    e.preventDefault();
    document.activeElement?.blur();
    history.redo();
  }
});

document.getElementById("add-btn").addEventListener("click", () => {
  const type = document.getElementById("node-type").value;
  const ids = store.getState().nodes.map((n) => n.id);

  actions.addNode({
    id: createId("n", ids),
    type,
    position: { x: 80 + Math.random() * 200, y: 200 + Math.random() * 100 },
    config: structuredClone(nodeDefaults[type]),
  });
});

let selectedNodeId = null;
let selectedEdgeId = null;

canvas.onSelect((id) => {
  selectedNodeId = id;
  panel.show(id);
});
canvas.onSelectEdge((id) => {
  selectedEdgeId = id;
});

function deleteSelected() {
  if (selectedEdgeId) {
    actions.removeEdge(selectedEdgeId);
    selectedEdgeId = null;
    return;
  }
  if (selectedNodeId) {
    actions.removeNode(selectedNodeId);
    selectedNodeId = null;
    panel.show(null);
  }
}

document.getElementById("delete-btn").addEventListener("click", deleteSelected);

document.addEventListener("keydown", (e) => {
  if (e.key !== "Delete" && e.key !== "Backspace") return;
  if (document.activeElement?.tagName === "INPUT") return;
  deleteSelected();
});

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
