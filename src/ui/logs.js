export function createLogs(container) {
  return {
    add(text, type = "") {
      const line = document.createElement("div");
      line.className = "log-line " + type;

      const time = document.createElement("span");
      time.className = "time";
      time.textContent = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      const message = document.createElement("span");
      message.textContent = text;

      line.append(time, message);
      container.appendChild(line);
      container.scrollTop = container.scrollHeight;
    },
    clear() {
      container.innerHTML = "";
    },
  };
}
