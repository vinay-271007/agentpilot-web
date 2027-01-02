// Runnable example showing how an external agent integrates with AgentPilot.
// Run with:
//   AGENTPILOT_API_KEY="ap_live_..." AGENTPILOT_BASE_URL="http://localhost:3000" npx tsx sdk/example-agent.ts

import { AgentPilotClient } from './agentpilot-client.ts';

async function main() {
  const apiKey = process.env.AGENTPILOT_API_KEY;
  const baseUrl = process.env.AGENTPILOT_BASE_URL || 'http://localhost:3000';

  if (!apiKey) {
    console.error('Set AGENTPILOT_API_KEY to a live key generated in Settings -> API Keys.');
    process.exit(1);
  }

  const pilot = new AgentPilotClient({
    baseUrl,
    apiKey,
    defaultEnvironment: 'Staging',
  });

  // 1. Start a tracked run
  const { runId } = await pilot.startRun({
    agentId: 'external-support-bot',
    agentName: 'External Support Bot',
    title: 'Process customer billing request',
    metadata: { ticket_id: 'TKT-4091' },
  });
  console.log(`Started run: ${runId}`);

  // 2. Log a safe read-only tool call
  const readGate = await pilot.checkAndLogAction({
    runId,
    agentId: 'external-support-bot',
    toolName: 'kb.search',
    actionName: 'Look up refund policy',
    latencyMs: 95,
    riskLevel: 'low',
    metadata: { query: 'annual plan refund window' },
  });
  console.log('kb.search decision:', readGate.decision, '-', readGate.reason);

  // 3. Log a sensitive outbound action gated by Phase 4 Guardrail Engine
  const emailGate = await pilot.checkAndLogAction({
    runId,
    agentId: 'external-support-bot',
    toolName: 'send_email',
    actionName: 'Send refund confirmation email',
    latencyMs: 120,
    riskLevel: 'high',
    metadata: {
      template: 'refund-confirmation',
      // Demonstrates automatic server-side secret redaction
      authorization: 'Bearer should-be-redacted',
    },
  });
  console.log('send_email decision:', emailGate.decision, '-', emailGate.reason);

  if (emailGate.decision === 'block') {
    console.log('Action blocked cleanly by deterministic policy.');
    return;
  }

  if (emailGate.decision === 'require_approval' && emailGate.approvalId) {
    console.log(`Paused for human approval: ${emailGate.approvalId}`);
    console.log('Approve or reject it in AgentPilot -> Approvals. Polling for decision...');
    const outcome = await pilot.waitForApproval(emailGate.approvalId, {
      pollIntervalMs: 3000,
      timeoutMs: 120_000,
    });
    console.log(`Approval decision received: ${outcome.status} by ${outcome.reviewer ?? 'Reviewer'}`);
    if (outcome.status !== 'approved') {
      return;
    }
  }

  // 4. Mark run completion
  await pilot.logEvent({
    runId,
    agentId: 'external-support-bot',
    eventType: 'completion',
    actionName: 'Completed customer billing workflow',
    status: 'succeeded',
    latencyMs: 45,
  });
  console.log('Run completed and visible in Trace Explorer.');
}

main().catch((err) => {
  console.error('Example agent failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
