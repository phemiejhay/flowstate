export function createPanel(container, store, actions) {
  let currentId = null;
  let onEditStart = () => {};
  let onEditEnd = () => {};

  function render() {
    const node = store.getState().nodes.find((n) => n.id === currentId);
    if (!node) {
      container.innerHTML = "<p>Select a node to edit it.</p>";
      return;
    }

    container.innerHTML = `<h3>${node.type} (${node.id})</h3>`;

    for (const [key, value] of Object.entries(node.config)) {
      const label = document.createElement("label");
      label.textContent = key;

      const input = document.createElement("input");

      if (typeof value === "boolean") {
        input.type = "checkbox";
        input.checked = value;
        input.addEventListener("change", () => {
          actions.updateNodeConfig(node.id, { [key]: input.checked });
        });
      } else {
        input.value = value;
        input.addEventListener("input", () => {
          const next =
            typeof value === "number" ? Number(input.value) : input.value;
          actions.updateNodeConfig(node.id, { [key]: next });
          input.addEventListener("focus", () => onEditStart());
          input.addEventListener("blur", () => onEditEnd());
        });
      }

      label.appendChild(input);
      container.appendChild(label);
    }
  }
  store.subscribe(() => {
    if (container.contains(document.activeElement)) return; // user is typing, don't rebuild
    render();
  });

  return {
    show(nodeId) {
      currentId = nodeId;
      render();
    },
    onEditStart(fn) {
      onEditStart = fn;
    },
    onEditEnd(fn) {
      onEditEnd = fn;
    },
  };
}
