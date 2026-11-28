import { nodeHandlers } from "./nodes.js";

export async function runWorkflow(workflow) {
  const trigger = workflow.nodes.find((n) => n.type === "trigger");
  if (!trigger) throw new Error("Workflow has no trigger node");

  await runNode(trigger.id, undefined, workflow);
}

async function runNode(nodeId, input, workflow) {
  const node = workflow.nodes.find((n) => n.id === nodeId);
  const handler = nodeHandlers[node.type];
  if (!handler) throw new Error(`Unknown node type: ${node.type}`);

  console.log(`▶ ${node.id} (${node.type})`);

  let result;
  try {
    result = await handler(node, input);
  } catch (error) {
    console.error(`✖ ${node.id} failed: ${error.message}`);
    return; // stop this path only
  }

  const { data, branch = "default" } = result;
  const nextEdges = workflow.edges.filter(
    (e) => e.from === nodeId && (e.branch ?? "default") === branch,
  );

  for (const edge of nextEdges) {
    await runNode(edge.to, data, workflow);
  }
}
