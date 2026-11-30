export const nodeDefaults = {
  trigger: { data: { score: 50 } },
  condition: { field: "score", gt: 50 },
  delay: { ms: 1000 },
  action: { message: "Do something" },
  transform: { field: "score", multiplyBy: 2 },
  http: { url: "https://api.example.com", shouldFail: false },
};
