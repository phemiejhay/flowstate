export function createActions(store) {
  return {
    addNode(node) {
      const wf = store.getState();
      store.setState({ ...wf, nodes: [...wf.nodes, node] });
    },

    removeNode(nodeId) {
      const wf = store.getState();
      store.setState({
        ...wf,
        nodes: wf.nodes.filter((n) => n.id !== nodeId),
        edges: wf.edges.filter((e) => e.from !== nodeId && e.to !== nodeId),
      });
    },

    updateNodeConfig(nodeId, config) {
      const wf = store.getState();
      store.setState({
        ...wf,
        nodes: wf.nodes.map((n) =>
          n.id === nodeId ? { ...n, config: { ...n.config, ...config } } : n,
        ),
      });
    },

    addEdge(edge) {
      const wf = store.getState();
      store.setState({ ...wf, edges: [...wf.edges, edge] });
    },

    removeEdge(edgeId) {
      const wf = store.getState();
      store.setState({ ...wf, edges: wf.edges.filter((e) => e.id !== edgeId) });
    },
    moveNode(nodeId, position) {
      const wf = store.getState();
      store.setState({
        ...wf,
        nodes: wf.nodes.map((n) => (n.id === nodeId ? { ...n, position } : n)),
      });
    },
  };
}
