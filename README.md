# Flowstate

A visual workflow automation builder, built with **vanilla JavaScript**: no frameworks, no libraries, no build step.

![Demo](docs/demo.gif)

**[Live demo](https://phemiejhay.github.io/flowstate/)**

Drag nodes onto a canvas, connect them, configure each one, and click Run to watch the workflow execute step by step.

## Features

- Visual editor: add, move, connect, and delete nodes and connections
- Six node types: trigger, condition (true/false branches), delay, action, transform, mock HTTP
- Execution engine with parallel branches, failure isolation, and live status highlighting
- Validation that catches cycles, orphan nodes, missing triggers, and bad connections
- Undo/redo with drag and typing grouped into single steps
- Auto-save to localStorage
- Hand-written test suite (no testing library)

## Run it locally

No install needed. Serve the folder with any static server:

```bash
npx serve
```

Then open the address it prints. (Opening `index.html` directly won't work, because browsers block ES modules over `file://`.)

Tests: open `/tests/` on the same server.

## How it's built

The code is split into layers, and each only knows about the one below it:

```
UI (canvas, panel, logs)  ->  State (store, history)  ->  Engine (run, validate)
```

### Key design decisions

**The engine never touches the DOM.** It reports progress through an event emitter (`node:start`, `node:success`, `node:error`...), and the UI just listens. That made the engine testable on its own and let me build it before any interface existed.

**Immutable state.** The store never edits the workflow in place. Every change creates a new object, which made undo/redo simple: history is just a stack of old states.

**Handlers return `{ data, branch }`.** The runner doesn't know what any node does. It runs a handler and follows the edges matching the returned branch. Adding a node type means adding one entry to an object.

**Parallel branches with `Promise.all`.** Independent branches run concurrently. Node handlers are wrapped in `try/catch`, so one failing branch doesn't stop the others.

**Validation returns every problem at once**, using depth-first search for cycle and reachability checks.

**Batched undo.** Dragging and typing are grouped, so one gesture is one undo step.

### Project structure

```
src/
  engine/   runner, node handlers, validation, event emitter
  state/    store, actions, history
  ui/       canvas, panel, logs
  utils/    storage, id generation
tests/      browser-based test suite
docs/       design notes
```

## Known limitations

- If parallel branches merge into one node, that node runs once per incoming branch.
- Triggers and HTTP calls are simulated; there is no backend.
- Mouse-first: no touch layout or keyboard-only editing yet.

## What I'd build next

- "Wait for all inputs" merge logic
- Pan and zoom on the canvas
- Export/import workflows as JSON files

[Demo](docs/screenshot.png)
