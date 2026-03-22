export function measureExecution<T>(fn: () => T, label: string, shouldLog = false): T {
  const start = performance.now();
  const result = fn();
  if (shouldLog) {
    const duration = (performance.now() - start).toFixed(2);
    console.log(`[opencode-fmt] ${label} in ${duration}ms`);
  }
  return result;
}
