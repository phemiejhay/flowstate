const KEY = "flowstate:workflow";

export function saveWorkflow(workflow) {
  localStorage.setItem(KEY, JSON.stringify(workflow));
}

export function loadWorkflow() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null; // corrupted data: ignore it
  }
}
