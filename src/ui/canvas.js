export function createCanvas(container, store, actions) {
  function render(workflow) {
    container.innerHTML = "";

    for (const node of workflow.nodes) {
      const el = document.createElement("div");
      el.className = "node";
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
}
