# Flowstate Design

## Workflow shape

{
"name": "Lead check",
"nodes": [
{ "id": "n1", "type": "trigger", "position": {"x": 0, "y": 0}, "config": {} }
],
"edges": [
{ "id": "e1", "from": "n1", "to": "n2", "branch": "default" }
]
}

## Node handler contract

Every handler is: async (node, input) => ({ data, branch? })

- data: what gets passed to the next node
- branch: which outgoing edges to follow (defaults to "default")
- Condition nodes return "true" or "false"

## Node types (v1)

trigger, condition, delay, action

## Validation rules

1. Exactly one trigger node
2. Every edge points to nodes that exist
3. No cycles
4. No orphan nodes (every non-trigger node must be reachable from the trigger)
5. Every node has a known type

## UI rules

- The UI never changes the workflow directly. It calls actions.
- Run status (running/success/error) is UI state, not workflow data, so it stays out of the store.
- The engine knows nothing about the UI. The UI listens to engine events.

## Config panel

- The form is generated from node.config: one input per key.
- Input type follows the value type: boolean = checkbox, number = number, else text.
- New nodes must be created with defaults for every key, so every setting is editable.

## History

- Undo/redo uses two stacks (past, future) of whole workflow states.
- Drags are batched into one history entry.
- Typing currently creates one entry per keystroke (to improve later).

## Persistence

- The workflow auto-saves to localStorage on every change.
- Reset clears the saved copy and reloads the default workflow.

## Connections

- Output ports sit on the right, the input port on the left.
- Condition nodes have two outputs (true/false), every other node has one (default).
- Dragging from an output port onto a node creates an edge through the store.
- Duplicate edges are ignored.

## Edge selection

- Each edge draws a visible line plus a wider invisible "hit" line, so thin lines are easy to click.
- Selecting a node deselects the edge, and the reverse.
- Delete works on whichever is selected (edge or node) and is undoable.

## Engine options

- The engine runs at full speed by default.
- The UI passes { stepDelay } to slow runs down so node status changes are visible.
- Typing in the panel is batched into one undo step per focus/blur.

## Testing

- Tests live in /tests and run in the browser at /tests/.
- A tiny hand-written runner: test() registers, runTests() runs each in try/catch.
- Covered: every validation rule, both condition branches, failure isolation, data transforms.

## Known limitations

- If parallel branches merge into one node, that node runs once per incoming branch.
