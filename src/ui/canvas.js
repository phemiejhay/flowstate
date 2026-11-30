export function createCanvas(container, store, actions) {
  const NODE_WIDTH = 150;
  const NODE_HEIGHT = 56;

  // UI state (not part of the workflow)
  const statuses = {};
  let selectedId = null;
  let selectedEdgeId = null;
  let dragging = null;
  let connecting = null;

  // Hooks that main.js fills in
  let onSelect = () => {};
  let onSelectEdge = () => {};
  let onDragStart = () => {};
  let onDragEnd = () => {};
  let onConnect = () => {};

  function render(workflow) {
    container.innerHTML = "";

    // 1. SVG layer for lines (behind the nodes)
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "connections");

    for (const edge of workflow.edges) {
      const from = workflow.nodes.find((n) => n.id === edge.from);
      const to = workflow.nodes.find((n) => n.id === edge.to);
      if (!from || !to) continue;

      const fromOutputs =
        from.type === "condition" ? ["true", "false"] : ["default"];
      const idx = Math.max(0, fromOutputs.indexOf(edge.branch ?? "default"));

      const x1 = from.position.x + NODE_WIDTH;
      const y1 =
        from.position.y +
        NODE_HEIGHT * (fromOutputs.length === 1 ? 0.5 : (30 + idx * 40) / 100);
      const x2 = to.position.x;
      const y2 = to.position.y + NODE_HEIGHT / 2;

      const dx = Math.max(40, Math.abs(x2 - x1) / 2);
      const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

      // Visible line
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      path.setAttribute("d", d);
      path.setAttribute(
        "class",
        "connection" + (edge.id === selectedEdgeId ? " selected" : ""),
      );
      svg.appendChild(path);

      // Wider invisible line, easier to click
      const hit = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      hit.setAttribute("d", d);
      hit.setAttribute("class", "connection-hit");
      hit.dataset.edgeId = edge.id;
      svg.appendChild(hit);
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

      const outputs =
        node.type === "condition" ? ["true", "false"] : ["default"];
      el.innerHTML = `
        <div class="port in" data-port="in"></div>
        <div class="type">${node.type}</div>
        <div class="id">${node.id}</div>
        ${outputs
          .map(
            (b, i) =>
              `<div class="port out" data-port="out" data-branch="${b}" style="top:${outputs.length === 1 ? 50 : 30 + i * 40}%" title="${b}"></div>`,
          )
          .join("")}
      `;
      container.appendChild(el);
    }
  }

  function drawPreview(e) {
    const svg = container.querySelector(".connections");
    svg.querySelector(".connection-preview")?.remove();

    const rect = container.getBoundingClientRect();
    const from = store.getState().nodes.find((n) => n.id === connecting.from);
    const x1 = from.position.x + NODE_WIDTH;
    const y1 = from.position.y + NODE_HEIGHT / 2;
    const x2 = e.clientX - rect.left;
    const y2 = e.clientY - rect.top;

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", `M ${x1} ${y1} L ${x2} ${y2}`);
    path.setAttribute("class", "connection-preview");
    svg.appendChild(path);
  }

  container.addEventListener("pointerdown", (e) => {
    // 1. Clicked on a connection line: select that edge
    const hit = e.target.closest(".connection-hit");
    if (hit) {
      selectedEdgeId = hit.dataset.edgeId;
      selectedId = null;
      onSelect(null);
      onSelectEdge(selectedEdgeId);
      render(store.getState());
      return;
    }

    // 2. Pressed on an output port: start connecting
    const port = e.target.closest(".port.out");
    if (port) {
      const nodeEl = port.closest(".node");
      connecting = { from: nodeEl.dataset.id, branch: port.dataset.branch };
      return;
    }

    // 3. Pressed on a node body: select and start dragging
    const el = e.target.closest(".node");
    if (!el) return;

    const node = store.getState().nodes.find((n) => n.id === el.dataset.id);

    selectedId = node.id;
    selectedEdgeId = null;
    onSelectEdge(null);
    onSelect(node.id);
    onDragStart();

    dragging = {
      id: node.id,
      offsetX: e.clientX - node.position.x,
      offsetY: e.clientY - node.position.y,
    };
    container.setPointerCapture(e.pointerId);
  });

  container.addEventListener("pointermove", (e) => {
    if (connecting) {
      drawPreview(e);
      return;
    }
    if (!dragging) return;
    actions.moveNode(dragging.id, {
      x: e.clientX - dragging.offsetX,
      y: e.clientY - dragging.offsetY,
    });
  });

  container.addEventListener("pointerup", (e) => {
    if (connecting) {
      const target = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest(".node");
      if (target && target.dataset.id !== connecting.from) {
        onConnect(connecting.from, target.dataset.id, connecting.branch);
      }
      connecting = null;
      render(store.getState()); // clears the preview line
      return;
    }
    if (dragging) onDragEnd();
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
    onSelectEdge(fn) {
      onSelectEdge = fn;
    },
    onDragStart(fn) {
      onDragStart = fn;
    },
    onDragEnd(fn) {
      onDragEnd = fn;
    },
    onConnect(fn) {
      onConnect = fn;
    },
  };
}
