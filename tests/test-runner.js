const results = [];

export function test(name, fn) {
  results.push({ name, fn });
}

export async function runTests(output) {
  let passed = 0;
  let failed = 0;

  for (const { name, fn } of results) {
    try {
      await fn();
      passed++;
      output.add(`✔ ${name}`, "success");
    } catch (error) {
      failed++;
      output.add(`✖ ${name}: ${error.message}`, "error");
    }
  }

  output.add(
    `${passed} passed, ${failed} failed`,
    failed ? "error" : "success",
  );
}

export function assertEqual(actual, expected, message = "") {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${message} expected ${e}, got ${a}`);
}
