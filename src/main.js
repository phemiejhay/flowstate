// ---------- Imports ----------
import { runWorkflow, engineEvents } from "./engine/runner.js";
import { createStore } from "./state/store.js";
import { createActions } from "./state/actions.js";
import { createHistory } from "./state/history.js";
import { createCanvas } from "./ui/canvas.js";
import { createLogs } from "./ui/logs.js";
import { createPanel } from "./ui/panel.js";
import { saveWorkflow, loadWorkflow } from "./utils/storage.js";
import { nodeDefaults } from "./engine/defaults.js";
import { createId } from "./utils/id.js";

// ---------- The example workflow (edit 1: new positions) ----------
const workflow = {
  name: "Lead pipeline",
  nodes: [
    {
      id: "n1",
      type: "trigger",
      position: { x: 230, y: 150 },
      config: { data: { score: 40 } },
    },
    {
      id: "n2",
      type: "transform",
      position: { x: 420, y: 150 },
      config: { field: "score", multiplyBy: 2 },
    },
    {
      id: "n3",
      type: "condition",
      position: { x: 610, y: 150 },
      config: { field: "score", gt: 50 },
    },
    {
      id: "n4",
      type: "http",
      position: { x: 800, y: 100 },
      config: { url: "https://api.example.com/crm", shouldFail: false },
    },
    {
      id: "n5",
      type: "action",
      position: { x: 990, y: 100 },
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

// ---------- State ----------
const store = createStore(loadWorkflow() ?? workflow);
const actions = createActions(store);
const history = createHistory(store);

store.subscribe((wf) => saveWorkflow(wf));

// ---------- UI pieces ----------
const panel = createPanel(document.getElementById("panel"), store, actions);
const canvas = createCanvas(document.getElementById("canvas"), store, actions);
const logs = createLogs(document.getElementById("logs"));

panel.onEditStart(() => history.beginBatch());
panel.onEditEnd(() => history.endBatch());
canvas.onDragStart(() => history.beginBatch());
canvas.onDragEnd(() => history.endBatch());

// ---------- Selection and deleting ----------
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

// ---------- Connecting nodes ----------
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

// ---------- Edit 2: add a step from the palette ----------
document.querySelectorAll("#palette .add").forEach((btn) => {
  btn.addEventListener("click", () => {
    const type = btn.dataset.type;
    const ids = store.getState().nodes.map((n) => n.id);

    actions.addNode({
      id: createId("n", ids),
      type,
      position: { x: 240 + Math.random() * 300, y: 300 + Math.random() * 120 },
      config: structuredClone(nodeDefaults[type]),
    });
  });
});

// ---------- Edit 3: undo and redo buttons ----------
document
  .getElementById("undo-btn")
  .addEventListener("click", () => history.undo());
document
  .getElementById("redo-btn")
  .addEventListener("click", () => history.redo());

// ---------- Keyboard shortcuts ----------
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey) {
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
    return;
  }

  if (e.key !== "Delete" && e.key !== "Backspace") return;
  if (document.activeElement?.tagName === "INPUT") return; // don't delete while typing
  deleteSelected();
});

// ---------- Edit 4: the log drawer ----------
const drawer = document.getElementById("log-drawer");
const logToggle = document.getElementById("log-toggle");

function setDrawer(open) {
  drawer.classList.toggle("open", open);
  logToggle.setAttribute("aria-expanded", String(open));
}

logToggle.addEventListener("click", () =>
  setDrawer(!drawer.classList.contains("open")),
);

// ---------- Edit 5: friendlier engine listeners ----------
engineEvents.on("run:start", ({ workflow }) => {
  canvas.clearStatuses();
  setDrawer(true);
  logs.add(`Started "${workflow.name}"`);
});
engineEvents.on("node:start", ({ node }) => {
  canvas.setStatus(node.id, "running");
  logs.add(`Running ${node.type} step ${node.id}`);
});
engineEvents.on("node:success", ({ node, branch }) => {
  canvas.setStatus(node.id, "success");
  const path = branch === "default" ? "" : `, took the ${branch} path`;
  logs.add(`${node.id} finished${path}`, "success");
});
engineEvents.on("node:error", ({ node, error }) => {
  canvas.setStatus(node.id, "error");
  logs.add(`${node.id} failed: ${error.message}`, "error");
});
engineEvents.on("run:end", () => logs.add("Workflow finished"));
engineEvents.on("run:invalid", ({ errors }) => {
  setDrawer(true);
  logs.add("Can't run yet. Fix these first:", "error");
  errors.forEach((e) => logs.add(e, "error"));
});

// ---------- Toolbar buttons ----------
document.getElementById("run-btn").addEventListener("click", () => {
  runWorkflow(store.getState(), { stepDelay: 400 });
});

document.getElementById("clear-btn").addEventListener("click", () => {
  logs.clear();
  canvas.clearStatuses();
});

// ---------- Edit 6: confirm before starting over ----------
document.getElementById("reset-btn").addEventListener("click", () => {
  if (
    !confirm(
      "Start over? This replaces your current workflow with the example.",
    )
  )
    return;
  localStorage.removeItem("flowstate:workflow");
  location.reload();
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
