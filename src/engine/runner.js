import { nodeHandlers } from "./nodes.js";
import { createEmitter } from "./events.js";
import { validateWorkflow } from "./validate.js";

export const engineEvents = createEmitter();

export async function runWorkflow(workflow, options = {}) {
  const errors = validateWorkflow(workflow);
  if (errors.length > 0) {
    engineEvents.emit("run:invalid", { workflow, errors });
    return;
  }

  const trigger = workflow.nodes.find((n) => n.type === "trigger");

  engineEvents.emit("run:start", { workflow });
  await runNode(trigger.id, undefined, workflow, options);
  engineEvents.emit("run:end", { workflow });
}

async function runNode(nodeId, input, workflow, options) {
  const node = workflow.nodes.find((n) => n.id === nodeId);
  const handler = nodeHandlers[node.type];
  if (!handler) throw new Error(`Unknown node type: ${node.type}`);

  engineEvents.emit("node:start", { node, input });

  if (options.stepDelay) {
    await new Promise((r) => setTimeout(r, options.stepDelay));
  }

  let result;
  try {
    result = await handler(node, input);
  } catch (error) {
    engineEvents.emit("node:error", { node, error });
    return;
  }

  const { data, branch = "default" } = result;
  engineEvents.emit("node:success", { node, data, branch });

  const nextEdges = workflow.edges.filter(
    (e) => e.from === nodeId && (e.branch ?? "default") === branch,
  );

  await Promise.all(
    nextEdges.map((edge) => runNode(edge.to, data, workflow, options)),
  );
}
