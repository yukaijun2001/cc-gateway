const initialWorkers = Number(process.env.GATEWAY_WORKERS || 1);
let gatewayWorkers = Number.isSafeInteger(initialWorkers) && initialWorkers > 0
  ? Math.min(64, initialWorkers)
  : 1;

export function getGatewayWorkers() {
  return gatewayWorkers;
}

export function setGatewayWorkers(value: unknown) {
  const workers = Number(value);
  if (!Number.isSafeInteger(workers) || workers < 1 || workers > 64) return false;
  gatewayWorkers = workers;
  return true;
}
