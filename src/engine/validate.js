import { nodeHandlers } from "./nodes.js";

export function validateWorkflow(workflow) {
  const errors = [];
  const ids = new Set(workflow.nodes.map((n) => n.id));

  // Rule 5: known node types
  for (const node of workflow.nodes) {
    if (!nodeHandlers[node.type]) {
      errors.push(`Node ${node.id} has unknown type "${node.type}"`);
    }
  }

  // Rule 1: exactly one trigger
  const triggers = workflow.nodes.filter((n) => n.type === "trigger");
  if (triggers.length === 0) errors.push("Workflow has no trigger node");
  if (triggers.length > 1)
    errors.push("Workflow has more than one trigger node");

  // Rule 2: edges point to real nodes
  for (const edge of workflow.edges) {
    if (!ids.has(edge.from))
      errors.push(`Edge ${edge.id} starts at missing node ${edge.from}`);
    if (!ids.has(edge.to))
      errors.push(`Edge ${edge.id} points to missing node ${edge.to}`);
  }

  // Stop here if the structure is broken, since graph checks need valid edges
  if (errors.length > 0) return errors;

  // Rule 3: no cycles
  if (hasCycle(workflow)) errors.push("Workflow contains a cycle");

  // Rule 4: no orphans
  const reachable = findReachable(triggers[0].id, workflow);
  for (const node of workflow.nodes) {
    if (!reachable.has(node.id)) {
      errors.push(`Node ${node.id} is not connected to the trigger`);
    }
  }

  return errors;
}

function findReachable(startId, workflow) {
  const seen = new Set();
  const stack = [startId];
  while (stack.length > 0) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const edge of workflow.edges) {
      if (edge.from === id) stack.push(edge.to);
    }
  }
  return seen;
}

function hasCycle(workflow) {
  const visiting = new Set();
  const done = new Set();

  function visit(id) {
    if (done.has(id)) return false;
    if (visiting.has(id)) return true; // we looped back to a node on the current path
    visiting.add(id);
    for (const edge of workflow.edges) {
      if (edge.from === id && visit(edge.to)) return true;
    }
    visiting.delete(id);
    done.add(id);
    return false;
  }

  return workflow.nodes.some((n) => visit(n.id));
}
