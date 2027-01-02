import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { redactString, sanitizeMetadata } from './src/lib/redaction.ts';
import {
  buildRuleBasedFallbackAnalysis,
  type AnalyzableEvent,
  type AnalyzableRun,
} from './src/lib/intelligenceFallback.ts';
import {
  isServerIngestionConfigured,
  registerV1Routes,
} from './server/ingestRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-helium';

function getConfiguredGeminiKey(): string | null {
  const raw = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY' || raw.includes('YOUR_GEMINI')) {
    return null;
  }
  return raw;
}

function clampQualityScore(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 75;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function sanitizeIncomingRun(raw: unknown): AnalyzableRun | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id.trim().slice(0, 120) : '';
  const agentId = typeof r.agentId === 'string' ? r.agentId.trim().slice(0, 120) : '';
  if (!id) return null;

  const validStatuses = new Set([
    'succeeded',
    'blocked',
    'pending_approval',
    'awaiting_approval',
    'failed',
  ]);
  const validRisks = new Set(['low', 'medium', 'high', 'critical']);

  return {
    id: redactString(id),
    agentId: redactString(agentId || 'unknown-agent'),
    agentName: redactString(String(r.agentName ?? 'Unknown Agent').slice(0, 160)),
    actionSummary: redactString(String(r.actionSummary ?? 'Agent execution').slice(0, 400)),
    triggerSource: redactString(String(r.triggerSource ?? 'API').slice(0, 160)),
    status: (validStatuses.has(String(r.status)) ? String(r.status) : 'succeeded') as AnalyzableRun['status'],
    riskLevel: (validRisks.has(String(r.riskLevel)) ? String(r.riskLevel) : 'low') as AnalyzableRun['riskLevel'],
    policyDecision: redactString(String(r.policyDecision ?? 'Allowed').slice(0, 400)),
    totalLatencyMs: Math.max(0, Math.round(Number(r.totalLatencyMs) || 0)),
    estimatedCostUsd: Math.max(0, Number(r.estimatedCostUsd) || 0),
    permittedOutput: redactString(String(r.permittedOutput ?? '').slice(0, 400)),
    isSimulated: Boolean(r.isSimulated),
  };
}

function sanitizeIncomingEvents(raw: unknown): AnalyzableEvent[] {
  if (!Array.isArray(raw)) return [];
  const validRisks = new Set(['low', 'medium', 'high', 'critical']);
  const validStatuses = new Set([
    'succeeded',
    'blocked',
    'pending_approval',
    'awaiting_approval',
    'failed',
  ]);
  const validDecisions = new Set(['allow', 'block', 'escalate', 'flag']);

  return raw.slice(0, 60).map((item, idx) => {
    const e = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const rawMeta =
      e.metadata && typeof e.metadata === 'object' && !Array.isArray(e.metadata)
        ? sanitizeMetadata(e.metadata as Record<string, unknown>)
        : {};
    const safeMeta: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawMeta).slice(0, 12)) {
      safeMeta[k] = typeof v === 'string' ? v.slice(0, 160) : JSON.stringify(v).slice(0, 160);
    }

    return {
      stepNumber: Math.max(1, Math.round(Number(e.stepNumber) || idx + 1)),
      eventType: typeof e.eventType === 'string' ? redactString(e.eventType.slice(0, 60)) : undefined,
      title: redactString(String(e.title ?? `Step ${idx + 1}`).slice(0, 200)),
      detail: redactString(String(e.detail ?? '').slice(0, 400)),
      toolName: typeof e.toolName === 'string' ? redactString(e.toolName.slice(0, 120)) : undefined,
      status: validStatuses.has(String(e.status))
        ? (String(e.status) as AnalyzableEvent['status'])
        : undefined,
      latencyMs: Math.max(0, Math.round(Number(e.latencyMs) || 0)),
      risk: (validRisks.has(String(e.risk)) ? String(e.risk) : 'low') as AnalyzableEvent['risk'],
      decision: validDecisions.has(String(e.decision))
        ? (String(e.decision) as AnalyzableEvent['decision'])
        : undefined,
      tokens: typeof e.tokens === 'number' && Number.isFinite(e.tokens) ? Math.max(0, Math.round(e.tokens)) : undefined,
      error: typeof e.error === 'string' && e.error.trim() ? redactString(e.error.slice(0, 300)) : undefined,
      metadata: safeMeta,
    };
  });
}

function getAllowedOrigins(): Set<string> {
  const configured = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const origins = new Set(configured);

  if (process.env.APP_URL) {
    origins.add(process.env.APP_URL.trim().replace(/\/+$/, ''));
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
    origins.add('http://localhost:5173');
    origins.add('http://127.0.0.1:5173');
  }

  return origins;
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Standard HTTP security headers.
  // X-Frame-Options: DENY is enforced on all /api/* JSON routes (and globally when
  // ENFORCE_FRAME_OPTIONS=true in standalone production hosting) so embedded dev
  // preview iframes remain functional.
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path.startsWith('/api/') || process.env.ENFORCE_FRAME_OPTIONS === 'true') {
      res.setHeader('X-Frame-Options', 'DENY');
    }
    next();
  });

  // Strict CORS allowlist for /api/* routes (never emits wildcard * on authenticated APIs).
  app.use('/api', (req, res, next) => {
    const originHeader = req.headers.origin;
    if (originHeader && typeof originHeader === 'string') {
      const normalized = originHeader.trim().replace(/\/+$/, '');
      const allowedOrigins = getAllowedOrigins();
      if (allowedOrigins.has(normalized)) {
        res.setHeader('Access-Control-Allow-Origin', normalized);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
        res.setHeader('Access-Control-Max-Age', '600');
      } else if (req.method === 'OPTIONS') {
        res.status(403).json({ error: 'Origin not permitted by ALLOWED_ORIGINS.' });
        return;
      }
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    const hasSupabaseUrl = Boolean((process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim());
    const hasSupabaseAnon = Boolean((process.env.VITE_SUPABASE_ANON_KEY || '').trim());
    const hasServiceRole = Boolean((process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim());
    res.json({
      ok: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      geminiConfigured: Boolean(getConfiguredGeminiKey()),
      supabaseConfigured: hasSupabaseUrl && (hasSupabaseAnon || hasServiceRole),
      ingestionConfigured: isServerIngestionConfigured(),
      model: MODEL_NAME,
    });
  });

  registerV1Routes(app);

  app.post('/api/intelligence/analyze', async (req, res) => {
    const run = sanitizeIncomingRun(req.body?.run);
    if (!run) {
      res.status(400).json({ error: 'Invalid request: missing run metadata.' });
      return;
    }
    const events = sanitizeIncomingEvents(req.body?.events);

    const apiKey = getConfiguredGeminiKey();
    if (!apiKey) {
      res.json(buildRuleBasedFallbackAnalysis(run, events, 'GEMINI_API_KEY not configured'));
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const sanitizedPayload = JSON.stringify({ run, events }, null, 2);

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: [
          'You are an AI agent observability and evaluation analyst for AgentPilot.',
          'Analyze ONLY the sanitized execution telemetry provided.',
          'Do NOT make, suggest overriding, or act as a deterministic security/permission gate—those decisions belong solely to AgentPilot\'s deterministic Guardrail Engine.',
          'Never fabricate secrets or private chain-of-thought.',
          'Return crisp, engineering-focused JSON matching the requested schema.',
          'If the run succeeded cleanly with no slow steps (>1000ms), errors, blocks, or approval pauses, set failure_explanation to null.',
          'Provide 2 to 4 concrete, actionable recommendations.',
        ].join(' '),
        input: `Analyze this sanitized AI agent execution run and its step-by-step events:\n\n${sanitizedPayload}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: {
                type: 'string',
                description: 'Crisp 2-3 sentence plain-English overview of the run.',
              },
              failure_explanation: {
                type: ['string', 'null'],
                description:
                  'Root-cause explanation if the run failed, slowed down, or was blocked/paused; otherwise null.',
              },
              quality_score: {
                type: 'integer',
                description: 'Overall execution quality score from 0 to 100.',
              },
              score_rationale: {
                type: 'string',
                description: 'One short sentence explaining the quality score.',
              },
              risk_notes: {
                type: 'string',
                description: 'Concise note on observed policy and tool risk signals.',
              },
              recommendations: {
                type: 'array',
                items: { type: 'string' },
                description: '2 to 4 concrete, actionable improvement suggestions.',
              },
            },
            required: [
              'summary',
              'failure_explanation',
              'quality_score',
              'score_rationale',
              'risk_notes',
              'recommendations',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Empty response received from Gemini API.');
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const recommendations = Array.isArray(parsed.recommendations)
        ? parsed.recommendations
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => redactString(item.trim().slice(0, 320)))
            .slice(0, 4)
        : [];

      res.json({
        summary: redactString(
          typeof parsed.summary === 'string' && parsed.summary.trim()
            ? parsed.summary.trim()
            : `Analyzed run ${run.id} (${run.status}) across ${events.length} events.`
        ),
        failureExplanation:
          typeof parsed.failure_explanation === 'string' && parsed.failure_explanation.trim()
            ? redactString(parsed.failure_explanation.trim())
            : null,
        qualityScore: clampQualityScore(parsed.quality_score),
        scoreRationale: redactString(
          typeof parsed.score_rationale === 'string' ? parsed.score_rationale.trim() : ''
        ),
        riskNotes: redactString(
          typeof parsed.risk_notes === 'string' ? parsed.risk_notes.trim() : ''
        ),
        recommendations:
          recommendations.length >= 1
            ? recommendations
            : ['Track this run against a repeatable evaluation dataset to catch regressions.'],
        modelUsed: MODEL_NAME,
        isSimulatedFallback: false,
        fallbackReason: null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini analysis request failed.';
      console.error('[AgentPilot Intelligence API] Gemini error:', message);
      if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(message)) {
        res.status(403).json({
          error: 'Gemini API rejected the key. Verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        res.status(429).json({
          error: 'Gemini API rate limit or quota reached. Please wait briefly and try again.',
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to complete Gemini analysis right now. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[AgentPilot] Server listening on http://localhost:${PORT} (Gemini configured: ${Boolean(
        getConfiguredGeminiKey()
      )})`
    );
  });
}

void createApp();
