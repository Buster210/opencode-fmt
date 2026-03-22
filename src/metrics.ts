export function measureExecution<T>(fn: () => T, label: string): { result: T; duration: string } {
  const start = performance.now();
  const result = fn();
  const duration = (performance.now() - start).toFixed(2);
  return { result, duration };
}
