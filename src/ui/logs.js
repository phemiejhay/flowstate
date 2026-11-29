export function createLogs(container) {
  return {
    add(text, type = "") {
      const line = document.createElement("div");
      line.className = type;
      line.textContent = new Date().toLocaleTimeString() + "  " + text;
      container.appendChild(line);
      container.scrollTop = container.scrollHeight;
    },
    clear() {
      container.innerHTML = "";
    },
  };
}
