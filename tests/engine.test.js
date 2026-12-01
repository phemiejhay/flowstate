import { test, assertEqual } from "./test-runner.js";
import { validateWorkflow } from "../src/engine/validate.js";
import { runWorkflow, engineEvents } from "../src/engine/runner.js";

// Helper: run a workflow and collect the ids of nodes that succeeded
async function collectRun(workflow) {
  const ran = [];
  const errors = [];
  const offSuccess = engineEvents.on("node:success", ({ node }) =>
    ran.push(node.id),
  );
  const offError = engineEvents.on("node:error", ({ node }) =>
    errors.push(node.id),
  );
  await runWorkflow(workflow);
  offSuccess();
  offError();
  return { ran, errors };
}

const base = () => ({
  name: "test",
  nodes: [
    {
      id: "n1",
      type: "trigger",
      position: { x: 0, y: 0 },
      config: { data: { score: 70 } },
    },
    {
      id: "n2",
      type: "condition",
      position: { x: 0, y: 0 },
      config: { field: "score", gt: 50 },
    },
    {
      id: "n3",
      type: "action",
      position: { x: 0, y: 0 },
      config: { message: "yes" },
    },
    {
      id: "n4",
      type: "action",
      position: { x: 0, y: 0 },
      config: { message: "no" },
    },
  ],
  edges: [
    { id: "e1", from: "n1", to: "n2" },
    { id: "e2", from: "n2", to: "n3", branch: "true" },
    { id: "e3", from: "n2", to: "n4", branch: "false" },
  ],
});

// ---- Validation ----

test("valid workflow has no errors", () => {
  assertEqual(validateWorkflow(base()), []);
});

test("rejects a workflow with no trigger", () => {
  const wf = base();
  wf.nodes[0].type = "action";
  assertEqual(
    validateWorkflow(wf).includes("Workflow has no trigger node"),
    true,
  );
});

test("rejects an unknown node type", () => {
  const wf = base();
  wf.nodes[2].type = "banana";
  assertEqual(validateWorkflow(wf).length > 0, true);
});

test("rejects an edge to a missing node", () => {
  const wf = base();
  wf.edges[0].to = "n99";
  assertEqual(validateWorkflow(wf).length > 0, true);
});

test("rejects an orphan node", () => {
  const wf = base();
  wf.nodes.push({
    id: "n5",
    type: "action",
    position: { x: 0, y: 0 },
    config: {},
  });
  assertEqual(validateWorkflow(wf).length > 0, true);
});

test("rejects a cycle", () => {
  const wf = base();
  wf.edges.push({ id: "e9", from: "n3", to: "n2" });
  assertEqual(validateWorkflow(wf).includes("Workflow contains a cycle"), true);
});

// ---- Execution ----

test("condition follows the true branch", async () => {
  const { ran } = await collectRun(base());
  assertEqual(ran, ["n1", "n2", "n3"]);
});

test("condition follows the false branch", async () => {
  const wf = base();
  wf.nodes[0].config.data.score = 10;
  const { ran } = await collectRun(wf);
  assertEqual(ran, ["n1", "n2", "n4"]);
});

test("a failing node halts its own path", async () => {
  const wf = base();
  wf.nodes[2] = {
    id: "n3",
    type: "http",
    position: { x: 0, y: 0 },
    config: { url: "x", shouldFail: true },
  };
  const { ran, errors } = await collectRun(wf);
  assertEqual(errors, ["n3"]);
  assertEqual(ran, ["n1", "n2"]);
});

test("transform changes data for later nodes", async () => {
  const wf = base();
  wf.nodes.splice(1, 0, {
    id: "nT",
    type: "transform",
    position: { x: 0, y: 0 },
    config: { field: "score", multiplyBy: 0 },
  });
  wf.edges[0] = { id: "e1", from: "n1", to: "nT" };
  wf.edges.push({ id: "e0", from: "nT", to: "n2" });
  const { ran } = await collectRun(wf);
  assertEqual(ran, ["n1", "nT", "n2", "n4"]); // score 70 * 0 = 0, so false branch
});

test("branches run in parallel, not one after another", async () => {
  const wf = {
    name: "parallel",
    nodes: [
      {
        id: "t",
        type: "trigger",
        position: { x: 0, y: 0 },
        config: { data: {} },
      },
      { id: "a", type: "delay", position: { x: 0, y: 0 }, config: { ms: 200 } },
      { id: "b", type: "delay", position: { x: 0, y: 0 }, config: { ms: 200 } },
    ],
    edges: [
      { id: "e1", from: "t", to: "a" },
      { id: "e2", from: "t", to: "b" },
    ],
  };

  const start = performance.now();
  await runWorkflow(wf);
  const elapsed = performance.now() - start;

  // Sequential would take ~400ms. Parallel takes ~200ms.
  assertEqual(elapsed < 350, true, `took ${Math.round(elapsed)}ms,`);
});
