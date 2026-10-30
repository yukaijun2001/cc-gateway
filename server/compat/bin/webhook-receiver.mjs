#!/usr/bin/env node
// Compatibility entry for the native start.sh/stop.sh process identity.
import { runWebhookReceiver } from "../../../docker/services/webhook-receiver.mjs";

runWebhookReceiver().catch(() => {
  console.error("Webhook receiver startup failed; check port and receipt-volume permissions");
  process.exitCode = 1;
});
