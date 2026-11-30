export function createCanvas(container, store, actions) {
  const statuses = {};
  let selectedId = null;
  let onSelect = () => {};
  let onDragStart = () => {};
  let onDragEnd = () => {};
  const NODE_WIDTH = 150;
  const NODE_HEIGHT = 56;

  function render(workflow) {
    container.innerHTML = "";

    // 1. SVG layer for lines (drawn first, so it sits behind the nodes)
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "connections");

    for (const edge of workflow.edges) {
      const from = workflow.nodes.find((n) => n.id === edge.from);
      const to = workflow.nodes.find((n) => n.id === edge.to);
      if (!from || !to) continue;

      // Start at the right-middle of the source, end at the left-middle of the target
      const x1 = from.position.x + NODE_WIDTH;
      const y1 = from.position.y + NODE_HEIGHT / 2;
      const x2 = to.position.x;
      const y2 = to.position.y + NODE_HEIGHT / 2;

      // A curve: the control points push the line out horizontally
      const dx = Math.max(40, Math.abs(x2 - x1) / 2);
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      path.setAttribute(
        "d",
        `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
      );
      path.setAttribute("class", "connection");
      svg.appendChild(path);
    }

    container.appendChild(svg);

    // 2. Nodes on top
    for (const node of workflow.nodes) {
      const el = document.createElement("div");
      el.className =
        "node " +
        (statuses[node.id] ?? "") +
        (node.id === selectedId ? " selected" : "");
      el.dataset.id = node.id;
      el.style.left = node.position.x + "px";
      el.style.top = node.position.y + "px";
      el.innerHTML = `<div class="type">${node.type}</div><div class="id">${node.id}</div>`;
      container.appendChild(el);
    }
  }

  // Dragging: one listener on the container, not one per node
  let dragging = null;

  container.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".node");
    if (!el) return;

    const node = store.getState().nodes.find((n) => n.id === el.dataset.id);

    selectedId = node.id;
    onSelect(node.id);
    container.addEventListener("pointerup", () => {
      if (dragging) onDragEnd();
      dragging = null;
    });

    dragging = {
      id: node.id,
      offsetX: e.clientX - node.position.x,
      offsetY: e.clientY - node.position.y,
    };
    container.setPointerCapture(e.pointerId);
  });

  container.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    actions.moveNode(dragging.id, {
      x: e.clientX - dragging.offsetX,
      y: e.clientY - dragging.offsetY,
    });
  });

  container.addEventListener("pointerup", () => {
    dragging = null;
  });

  store.subscribe(render);
  render(store.getState());

  return {
    setStatus(nodeId, status) {
      statuses[nodeId] = status;
      render(store.getState());
    },
    clearStatuses() {
      for (const id in statuses) delete statuses[id];
      render(store.getState());
    },
    onSelect(fn) {
      onSelect = fn;
    },
    onDragStart(fn) {
      onDragStart = fn;
    },
    onDragEnd(fn) {
      onDragEnd = fn;
    },
  };
}
