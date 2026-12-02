const TITLES = {
  trigger: "Trigger",
  condition: "Condition",
  delay: "Delay",
  action: "Action",
  transform: "Transform",
  http: "HTTP request",
};

const FIELD_NAMES = {
  field: "Value to use",
  gt: "Passes when greater than",
  ms: "Wait (milliseconds)",
  message: "Message",
  multiplyBy: "Multiply by",
  url: "URL",
  shouldFail: "Simulate a failure",
};

export function createPanel(container, store, actions) {
  let currentId = null;
  let onEditStart = () => {};
  let onEditEnd = () => {};

  function render() {
    const node = store.getState().nodes.find((n) => n.id === currentId);
    container.classList.toggle("open", Boolean(node));
    container.innerHTML = "";
    if (!node) return;

    const heading = document.createElement("h2");
    heading.textContent = TITLES[node.type] ?? node.type;
    const meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = `Step ${node.id}`;
    container.append(heading, meta);

    let fieldCount = 0;

    for (const [key, value] of Object.entries(node.config)) {
      if (typeof value === "object") continue; // nested data isn't editable yet
      fieldCount++;

      const label = document.createElement("label");
      const text = document.createElement("span");
      text.textContent = FIELD_NAMES[key] ?? key;

      const input = document.createElement("input");

      if (typeof value === "boolean") {
        label.className = "check";
        input.type = "checkbox";
        input.checked = value;
        input.addEventListener("change", () => {
          actions.updateNodeConfig(node.id, { [key]: input.checked });
        });
        label.append(input, text);
      } else {
        input.type = typeof value === "number" ? "number" : "text";
        input.value = value;
        input.addEventListener("focus", () => onEditStart());
        input.addEventListener("blur", () => onEditEnd());
        input.addEventListener("input", () => {
          const next =
            typeof value === "number" ? Number(input.value) : input.value;
          actions.updateNodeConfig(node.id, { [key]: next });
        });
        label.append(text, input);
      }

      container.appendChild(label);
    }

    if (fieldCount === 0) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "This step has no settings.";
      container.appendChild(empty);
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
