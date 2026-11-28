export const nodeHandlers = {
  trigger: async (node) => {
    return { data: node.config.data ?? {} };
  },

  condition: async (node, input) => {
    const { field, gt } = node.config;
    const passed = input[field] > gt;
    return { data: input, branch: passed ? "true" : "false" };
  },

  delay: async (node, input) => {
    await new Promise((resolve) => setTimeout(resolve, node.config.ms ?? 1000));
    return { data: input };
  },

  action: async (node, input) => {
    console.log("ACTION:", node.config.message, input);
    return { data: input };
  },
};
