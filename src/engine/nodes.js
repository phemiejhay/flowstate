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

  transform: async (node, input) => {
    const { field, multiplyBy = 1 } = node.config;
    return { data: { ...input, [field]: input[field] * multiplyBy } };
  },

  http: async (node, input) => {
    const { url, shouldFail = false } = node.config;
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (shouldFail) throw new Error(`Request to ${url} failed`);
    return { data: { ...input, response: { status: 200, url } } };
  },
};
