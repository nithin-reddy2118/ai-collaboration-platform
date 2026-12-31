import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { PROVIDER_PRESETS, buildCatalogModels } from './src/services/providerCatalog.ts';
import { getAuthStore } from './src/server/db.ts';
import {
  requestOtp,
  verifyOtp,
  logLoginEvent,
  getRecentLoginLogs,
} from './src/services/otpService.ts';
import type {
  ProviderConnection,
  ModelInfo,
  User,
  ChatRoom,
  ChatMessage,
  Agent,
  FileItem,
  TaskItem,
  RiskItem,
  DiscoveredFreeService,
  AITool,
} from './src/types/index.ts';

dotenv.config();

const app = express();
app.use(express.json({ limit: '15mb' }));

const PORT = Number(process.env.PORT || 3000);
const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');

interface StreamOpts {
  systemInstruction?: string;
  temperature?: number;
  maxTokens?: number;
}

const usersState: User[] = [
  {
    id: 'u1',
    name: 'Nithin Reddy',
    email: 'nithin@example.com',
    avatar: '',
    role: 'owner',
    status: 'online',
    initials: 'NR',
  },
  {
    id: 'u2',
    name: 'Gokul R',
    email: 'gokul@example.com',
    avatar: '',
    role: 'admin',
    status: 'online',
    initials: 'GR',
  },
  {
    id: 'u3',
    name: 'Collaborator',
    email: 'collab@example.com',
    avatar: '',
    role: 'member',
    status: 'online',
    initials: 'CB',
  },
];

let currentUser: User = usersState[0];
let coinBalance = 86;

const providerConnections: ProviderConnection[] = PROVIDER_PRESETS.map((preset) => {
  const envVal = process.env[preset.envVarName] || '';
  const connected = preset.isLocal ? true : Boolean(envVal.trim());
  const keySource: ProviderConnection['keySource'] = preset.isLocal
    ? 'local'
    : connected
    ? 'env'
    : 'none';
  return {
    id: preset.id,
    name: preset.name,
    providerKey: preset.providerKey,
    envVarName: preset.envVarName,
    apiKeyMasked: connected && !preset.isLocal ? '••••••••' : '',
    keySource,
    verified: false,
    baseUrl:
      (preset.baseUrlEnvVar && process.env[preset.baseUrlEnvVar]) ||
      (preset.isLocal && process.env[preset.envVarName]) ||
      preset.defaultBaseUrl,
    apiFormat: preset.apiFormat,
    connected,
    isLocal: Boolean(preset.isLocal),
    modelsAvailable: preset.models.length,
    docsUrl: preset.docsUrl,
    signupUrl: preset.signupUrl,
    authType: preset.authType,
    freeTierAvailable: preset.freeTierAvailable,
    freeTierDetails: preset.freeTierDetails,
    rateLimits: preset.rateLimits,
    supportedCapabilities: Array.from(new Set(preset.models.flatMap((m) => m.capabilities))),
    quotaTokens: 250000,
    usedTokens: 0,
  };
});

let modelsState: ModelInfo[] = buildCatalogModels(providerConnections);

const roomsState: ChatRoom[] = [
  {
    id: 'room_alpha',
    name: 'AI Studio Lab',
    subtitle: 'Multi-provider playground & live room collaboration',
    isLive: true,
    selectedModelIds: ['gemini-2.5-flash', 'gpt-4.1-mini', 'claude-sonnet-4'],
    executionMode: 'real',
    routerMode: 'manual',
    compareMultiEnabled: false,
    systemInstruction: 'You are a helpful AI assistant inside a collaborative studio workspace.',
    temperature: 0.7,
    maxTokens: 2048,
    participants: [
      { userId: 'u1', name: 'Nithin Reddy', role: 'owner', initials: 'NR', avatarBg: '#1a73e8', isOnline: true },
      { userId: 'u2', name: 'Gokul R', role: 'member', initials: 'GR', avatarBg: '#0f9d58', isOnline: true },
    ],
    enabledTools: ['code', 'search'],
    budget: { total: 100, used: 0, currency: 'USD' },
    whisperMode: false,
    humanApprovalRequired: false,
    unreadCount: 0,
    lastActivity: new Date().toISOString(),
  },
  {
    id: 'room_orchestration',
    name: 'Multi-Model Arena',
    subtitle: 'Parallel & sequential model orchestration room',
    isLive: true,
    selectedModelIds: ['gemini-2.5-flash', 'deepseek-chat', 'groq-llama-3-3-70b'],
    executionMode: 'real',
    routerMode: 'broadcast',
    compareMultiEnabled: true,
    systemInstruction: 'Provide clear, structured, well-reasoned responses.',
    temperature: 0.6,
    maxTokens: 2048,
    participants: [
      { userId: 'u1', name: 'Nithin Reddy', role: 'owner', initials: 'NR', avatarBg: '#1a73e8', isOnline: true },
    ],
    enabledTools: ['code'],
    budget: { total: 100, used: 0, currency: 'USD' },
    whisperMode: false,
    humanApprovalRequired: true,
    unreadCount: 0,
    lastActivity: new Date().toISOString(),
  },
];

let activeRoomId = 'room_alpha';

const messagesByRoom: Record<string, ChatMessage[]> = {
  room_alpha: [],
  room_orchestration: [],
};

const agentsState: Agent[] = [
  {
    id: 'agent_architect',
    name: 'System Architect',
    category: 'Coding',
    description: 'Designs modular APIs, state flows, and clean TypeScript architectures.',
    avatar: 'SA',
    systemPrompt: 'You are a senior systems architect. Focus on clean modularity, edge cases, and practical code.',
    modelId: 'claude-sonnet-4',
    temperature: 0.4,
    tools: ['code'],
    knowledgeFiles: [],
    visibility: 'workspace',
    creator: 'Nithin Reddy',
    rating: 4.9,
    usageCount: 12,
    isFeatured: true,
  },
  {
    id: 'agent_critic',
    name: 'Response Evaluator',
    category: 'Reasoning',
    description: 'Critiques accuracy, compares tradeoffs, and synthesizes multi-model answers.',
    avatar: 'RE',
    systemPrompt: 'Evaluate claims carefully, highlight assumptions, and provide a concise synthesis.',
    modelId: 'gemini-2.5-pro',
    temperature: 0.3,
    tools: ['search'],
    knowledgeFiles: [],
    visibility: 'workspace',
    creator: 'Gokul R',
    rating: 4.8,
    usageCount: 8,
    isFeatured: true,
  },
];

const filesState: FileItem[] = [];
const tasksState: TaskItem[] = [
  {
    id: 'task_1',
    title: 'Configure provider API keys in .env',
    description: 'Add keys for active providers and test endpoints in Provider Hub.',
    status: 'in_progress',
    priority: 'high',
    assignedTo: { type: 'user', id: 'u1', name: 'Nithin Reddy' },
    dueDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    roomId: 'room_alpha',
    createdAt: new Date().toISOString(),
    activityHistory: [{ action: 'Created task', timestamp: new Date().toISOString(), actor: 'Nithin Reddy' }],
  },
];

const risksState: RiskItem[] = [
  {
    id: 'risk_1',
    title: 'Multi-model fanout token spend',
    description: 'Broadcasting a prompt to multiple paid models multiplies token usage per turn.',
    severity: 'medium',
    status: 'pending',
    timestamp: new Date().toISOString(),
    agentOrModel: 'Broadcast Router',
  },
];

const freeServicesState: DiscoveredFreeService[] = PROVIDER_PRESETS.flatMap((p) =>
  p.models
    .filter((m) => m.isFree || p.isLocal)
    .map((m) => ({
      provider: p.name,
      providerKey: p.providerKey,
      model: m.name,
      modelIdentifier: m.modelIdentifier,
      docsUrl: p.docsUrl,
      signupUrl: p.signupUrl,
      freeAvailability: p.freeTierDetails,
      usageLimits: p.rateLimits,
      rateLimits: p.rateLimits,
      trialExpiration: p.isLocal ? 'Local / No cloud expiry' : 'Subject to provider tier',
      requiresPersonalCredentials: !p.isLocal,
      capabilities: m.capabilities,
      recommendedTask: m.category,
    }))
);

const toolsState: AITool[] = [
  {
    id: 'tool_code',
    name: 'Code & TypeScript Inspector',
    category: 'Coding',
    description: 'Inspects code snippets, schemas, and architecture patterns in rooms.',
    provider: 'Workspace',
    status: 'available',
    icon: 'code',
    capabilities: ['Code Review', 'Refactoring'],
  },
  {
    id: 'tool_search',
    name: 'Grounded Research',
    category: 'Research',
    description: 'Supports web-grounded queries when paired with search-enabled models.',
    provider: 'Perplexity / Gemini',
    status: 'available',
    icon: 'search',
    capabilities: ['Citations', 'Synthesis'],
  },
];

const auditLogs: { id: string; timestamp: string; actor: string; action: string; detail: string }[] = [];

function logAudit(actor: string, action: string, detail: string) {
  auditLogs.unshift({
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    detail,
  });
  if (auditLogs.length > 200) auditLogs.length = 200;
}

function getApiKeyForProvider(providerKey: string): string {
  const preset = PROVIDER_PRESETS.find((p) => p.providerKey === providerKey);
  if (!preset) return '';
  return process.env[preset.envVarName] || '';
}

function getBaseUrlForProvider(providerKey: string): string {
  const preset = PROVIDER_PRESETS.find((p) => p.providerKey === providerKey);
  const conn = providerConnections.find((c) => c.providerKey === providerKey);
  return (
    conn?.baseUrl ||
    (preset?.baseUrlEnvVar && process.env[preset.baseUrlEnvVar]) ||
    preset?.defaultBaseUrl ||
    ''
  );
}

async function* streamFromModel(
  modelId: string,
  prompt: string,
  opts: StreamOpts = {}
): AsyncGenerator<{ delta?: string; done?: boolean; error?: string }> {
  const model = modelsState.find((m) => m.id === modelId);
  if (!model) {
    yield { error: `Unknown model: ${modelId}` };
    return;
  }
  const preset = PROVIDER_PRESETS.find((p) => p.providerKey === model.providerKey);
  const apiKey = getApiKeyForProvider(model.providerKey);
  const baseUrl = getBaseUrlForProvider(model.providerKey);

  if (!preset?.isLocal && preset?.authType !== 'none_local' && !apiKey) {
    yield {
      error: `Missing API key for ${model.provider}. Set ${preset?.envVarName} in .env or connect it in Provider / Admin settings.`,
    };
    return;
  }

  const temperature = typeof opts.temperature === 'number' ? opts.temperature : 0.7;
  const maxTokens = typeof opts.maxTokens === 'number' ? opts.maxTokens : 2048;

  if (model.providerKey === 'gemini') {
    const ai = new GoogleGenAI({ apiKey });
    const stream = await ai.models.generateContentStream({
      model: model.modelIdentifier,
      contents: prompt,
      config: {
        systemInstruction: opts.systemInstruction || undefined,
        temperature,
        maxOutputTokens: maxTokens,
      },
    });
    for await (const chunk of stream) {
      if (chunk.text) {
        yield { delta: chunk.text };
      }
    }
    yield { done: true };
    return;
  }

  if (model.providerKey === 'anthropic') {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: model.modelIdentifier,
        max_tokens: maxTokens,
        temperature,
        stream: true,
        ...(opts.systemInstruction ? { system: opts.systemInstruction } : {}),
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok || !res.body) {
      yield { error: `Anthropic API error (${res.status}): ${await res.text()}` };
      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const l of lines) {
        const line = l.trim();
        if (!line.startsWith('data:')) continue;
        const raw = line.slice(5).trim();
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
            yield { delta: parsed.delta.text };
          }
          if (parsed.type === 'message_stop') {
            yield { done: true };
            return;
          }
        } catch {}
      }
    }
    yield { done: true };
    return;
  }

  if (model.providerKey === 'ollama') {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: model.modelIdentifier,
        stream: true,
        options: { temperature, num_predict: maxTokens },
        messages: [
          ...(opts.systemInstruction ? [{ role: 'system', content: opts.systemInstruction }] : []),
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok || !res.body) {
      yield { error: `Ollama error (${res.status}): ${await res.text()}` };
      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const l of lines) {
        const line = l.trim();
        if (!line) continue;
        try {
          const parsed = JSON.parse(line);
          if (parsed.message?.content) yield { delta: parsed.message.content };
          if (parsed.done) {
            yield { done: true };
            return;
          }
        } catch {}
      }
    }
    yield { done: true };
    return;
  }

  const cleanBase = baseUrl.replace(/\/+$/, '');
  const endpoint = cleanBase.endsWith('/chat/completions') ? cleanBase : `${cleanBase}/chat/completions`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (model.providerKey === 'azure') {
    headers['api-key'] = apiKey;
  } else if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }
  if (model.providerKey === 'openrouter') {
    headers['HTTP-Referer'] = process.env.APP_URL || `http://localhost:${PORT}`;
    headers['X-Title'] = 'AI Collaboration Platform';
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model.modelIdentifier,
      stream: true,
      temperature,
      max_tokens: maxTokens,
      messages: [
        ...(opts.systemInstruction ? [{ role: 'system', content: opts.systemInstruction }] : []),
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!res.ok || !res.body) {
    yield { error: `${model.provider} API error (${res.status}): ${await res.text()}` };
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const frames = buf.split('\n\n');
    buf = frames.pop() || '';
    for (const frame of frames) {
      const line = frame.split('\n').find((l) => l.startsWith('data:'));
      if (!line) continue;
      const raw = line.slice(5).trim();
      if (!raw || raw === '[DONE]') {
        yield { done: true };
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        const delta =
          parsed.choices?.[0]?.delta?.content ??
          parsed.choices?.[0]?.delta?.reasoning_content ??
          '';
        if (delta) yield { delta };
      } catch {}
    }
  }
  yield { done: true };
}

// Auth routes
app.get('/api/auth/me', (_req, res) => {
  res.json({
    user: currentUser,
    users: usersState,
    coinBalance,
    providers: providerConnections,
  });
});

app.post('/api/auth/switch-user', (req, res) => {
  const found = usersState.find((u) => u.id === req.body?.userId);
  if (found) currentUser = found;
  logAudit(currentUser.name, 'switch_user', `Active user set to ${currentUser.name}`);
  res.json({ user: currentUser });
});

function getRequestMeta(req: express.Request) {
  const forwarded = req.headers['x-forwarded-for'];
  const forwardedIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
    ? forwarded.split(',')[0]?.trim()
    : '';
  return {
    ipAddress: forwardedIp || req.socket?.remoteAddress || req.ip || 'unknown',
    userAgent: String(req.headers['user-agent'] || 'unknown'),
  };
}

function setActiveUserByEmail(email: string, name?: string): User {
  const existing = usersState.find((u) => u.email.toLowerCase() === email);
  if (existing) {
    currentUser = existing;
  } else if (email) {
    const cleanName = (name && name.trim()) || email.split('@')[0] || 'Member';
    currentUser = {
      id: `u_${Date.now()}`,
      name: cleanName,
      email,
      avatar: '',
      role: 'member',
      status: 'online',
      initials: cleanName.slice(0, 2).toUpperCase(),
    };
    usersState.push(currentUser);
  }
  return currentUser;
}

app.post('/api/auth/request-otp', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ success: false, error: 'Email is required.' });
  }
  try {
    const result = await requestOtp(email, getRequestMeta(req));
    logAudit(email, 'request_otp', `OTP sent via Gmail to ${email}`);
    return res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send OTP email.';
    return res.status(500).json({ success: false, error: message });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const otp = String(req.body?.otp ?? req.body?.code ?? '').trim();
  const name = typeof req.body?.name === 'string' ? req.body.name : undefined;
  if (!email || !otp) {
    return res.status(400).json({ success: false, error: 'Email and OTP code are required.' });
  }

  try {
    const verification = await verifyOtp(email, otp, getRequestMeta(req));
    if (!verification.valid) {
      return res.status(401).json({
        success: false,
        status: verification.status,
        error: verification.error,
      });
    }

    const user = setActiveUserByEmail(email, name);
    logAudit(user.name, 'otp_login', `Verified Gmail OTP login for ${user.email}`);
    return res.json({ user, success: true, status: verification.status });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to verify OTP.';
    return res.status(500).json({ success: false, error: message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const rawOtp = req.body?.otp ?? req.body?.code;

  try {
    if (rawOtp !== undefined) {
      const verification = await verifyOtp(email, String(rawOtp), getRequestMeta(req));
      if (!verification.valid) {
        return res.status(401).json({
          success: false,
          status: verification.status,
          error: verification.error,
        });
      }
      const user = setActiveUserByEmail(email);
      logAudit(user.name, 'otp_login', `Verified Gmail OTP login for ${user.email}`);
      return res.json({ user, success: true, status: verification.status });
    }

    const user = setActiveUserByEmail(email);
    if (email) {
      await logLoginEvent(email, 'LOGIN_SUCCESS', getRequestMeta(req));
    }
    return res.json({ user, success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Login failed.';
    return res.status(500).json({ success: false, error: message });
  }
});

app.get('/api/admin/login-logs', async (_req, res) => {
  try {
    const logs = await getRecentLoginLogs(100);
    return res.json({ logs });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load login logs.';
    return res.status(500).json({ success: false, error: message });
  }
});

app.post('/api/auth/signup', (req, res) => {
  const { name, email, role } = req.body || {};
  const cleanName = String(name || 'New Member').trim();
  const cleanEmail = String(email || `${Date.now()}@example.com`).trim();
  const newUser: User = {
    id: `u_${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    avatar: '',
    role: role === 'admin' ? 'admin' : 'member',
    status: 'online',
    initials: cleanName.slice(0, 2).toUpperCase(),
  };
  usersState.push(newUser);
  currentUser = newUser;
  res.json({ user: currentUser, success: true });
});

// Models routes
app.get('/api/models', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const provider = String(req.query.provider || 'all').toLowerCase();
  const tier = String(req.query.tier || 'all').toLowerCase();

  const filtered = modelsState.filter((m) => {
    const matchesQ =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.modelIdentifier.toLowerCase().includes(q) ||
      m.provider.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q);
    const matchesProv = provider === 'all' || m.providerKey.toLowerCase() === provider;
    const matchesTier =
      tier === 'all' ||
      (tier === 'free' && (m.isFree || m.tier === 'free' || m.tier === 'local')) ||
      (tier === 'paid' && !m.isFree && m.tier !== 'local');
    return matchesQ && matchesProv && matchesTier;
  });

  res.json({ models: filtered });
});

app.post('/api/models', (req, res) => {
  const body = req.body || {};
  const prov = providerConnections.find((p) => p.providerKey === body.providerKey) || providerConnections[0];
  const newModel: ModelInfo = {
    id: body.id || `custom_${Date.now()}`,
    name: body.name || body.modelIdentifier || 'Custom Model',
    provider: prov?.name || body.provider || 'Custom',
    providerKey: prov?.providerKey || body.providerKey || 'custom',
    modelIdentifier: body.modelIdentifier || 'custom-model',
    category: body.category || 'General AI',
    description: body.description || 'Added via AI Collaboration Platform',
    capabilities: Array.isArray(body.capabilities) ? body.capabilities : ['Chat', 'Streaming'],
    inputTypes: ['text'],
    outputTypes: ['text'],
    contextWindow: body.contextWindow || '128K',
    costPer1kTokens: body.costPer1kTokens || { input: 0, output: 0 },
    isFree: Boolean(body.isFree),
    tier: body.isFree ? 'free' : 'paid',
    connected: Boolean(prov?.connected),
    enabled: body.enabled !== false,
    isFavorite: false,
    avatarBg: '#1a73e8',
    accentColor: '#1a73e8',
    iconName: prov?.providerKey || 'custom',
    isCustom: true,
    requiresKey: true,
    statusMessage: prov?.connected ? 'Ready' : `Requires ${prov?.envVarName || 'API key'}`,
  };
  modelsState.unshift(newModel);
  logAudit(currentUser.name, 'add_model', `${newModel.name} (${newModel.modelIdentifier})`);
  res.status(201).json({ model: newModel, success: true });
});

app.patch('/api/models/:id', (req, res) => {
  const idx = modelsState.findIndex((m) => m.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Model not found' });
  modelsState[idx] = { ...modelsState[idx], ...req.body };
  res.json({ model: modelsState[idx] });
});

app.post('/api/models/:id/favorite', (req, res) => {
  const m = modelsState.find((x) => x.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Model not found' });
  m.isFavorite = !m.isFavorite;
  res.json({ model: m });
});

app.post('/api/models/:id/toggle-enable', (req, res) => {
  const m = modelsState.find((x) => x.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Model not found' });
  m.enabled = !m.enabled;
  res.json({ model: m });
});

app.delete('/api/models/:id', (req, res) => {
  modelsState = modelsState.filter((m) => m.id !== req.params.id);
  res.json({ success: true });
});

// Providers & Discovery routes
app.get('/api/free-discovery', (_req, res) => {
  res.json({ freeServices: freeServicesState, totalFreeModels: freeServicesState.length });
});

app.get('/api/providers', (_req, res) => {
  res.json({ providers: providerConnections });
});

app.post('/api/providers/custom', (req, res) => {
  const { name, baseUrl, apiFormat, apiKey, modelsAvailable } = req.body || {};
  const key = `custom_${Date.now()}`;
  const conn: ProviderConnection = {
    id: `prov_${key}`,
    name: String(name || 'Custom Provider').trim(),
    providerKey: key,
    envVarName: '',
    apiKeyMasked: apiKey ? '••••••••' : '',
    keySource: apiKey ? 'custom' : 'none',
    verified: false,
    baseUrl: String(baseUrl || '').trim(),
    apiFormat: apiFormat || 'openai_compatible',
    connected: Boolean(baseUrl),
    modelsAvailable: Number(modelsAvailable) || 1,
    docsUrl: '',
    signupUrl: '',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'Custom endpoint configuration',
    rateLimits: 'Custom endpoint limits',
    supportedCapabilities: ['Chat', 'Streaming'],
    isCustom: true,
    quotaTokens: 250000,
    usedTokens: 0,
  };
  providerConnections.push(conn);
  res.status(201).json({ provider: conn });
});

app.post('/api/providers/:id/connect', (req, res) => {
  const prov = providerConnections.find((p) => p.id === req.params.id || p.providerKey === req.params.id);
  if (!prov) return res.status(404).json({ error: 'Provider not found' });

  const { apiKey, baseUrl, quotaTokens } = req.body || {};
  if (typeof apiKey === 'string' && apiKey.trim()) {
    if (prov.envVarName) process.env[prov.envVarName] = apiKey.trim();
    prov.apiKeyMasked = '••••••••';
    prov.keySource = 'custom';
  }
  if (typeof baseUrl === 'string' && baseUrl.trim()) {
    prov.baseUrl = baseUrl.trim();
  }
  if (typeof quotaTokens === 'number' && !Number.isNaN(quotaTokens)) {
    prov.quotaTokens = quotaTokens;
  }
  prov.connected = true;
  modelsState = buildCatalogModels(providerConnections, modelsState);
  logAudit(currentUser.name, 'connect_provider', prov.name);
  res.json({ provider: prov });
});

app.post('/api/providers/:id/disconnect', (req, res) => {
  const prov = providerConnections.find((p) => p.id === req.params.id || p.providerKey === req.params.id);
  if (!prov) return res.status(404).json({ error: 'Provider not found' });
  if (prov.envVarName && !prov.isLocal) {
    delete process.env[prov.envVarName];
  }
  prov.connected = Boolean(prov.isLocal);
  prov.apiKeyMasked = '';
  modelsState = buildCatalogModels(providerConnections, modelsState);
  logAudit(currentUser.name, 'disconnect_provider', prov.name);
  res.json({ provider: prov });
});

app.post('/api/providers/:id/test', async (req, res) => {
  const start = Date.now();
  const prov = providerConnections.find((p) => p.id === req.params.id || p.providerKey === req.params.id);
  if (!prov) return res.status(404).json({ error: 'Provider not found' });
  const key = getApiKeyForProvider(prov.providerKey);
  if (!prov.isLocal && prov.authType !== 'none_local' && !key) {
    return res.json({
      success: false,
      error: `Missing ${prov.envVarName} credential`,
      latencyMs: Date.now() - start,
      provider: prov,
    });
  }
  prov.lastTested = new Date().toISOString();
  prov.verified = true;
  res.json({
    success: true,
    message: `${prov.name} endpoint configured`,
    latencyMs: Date.now() - start,
    provider: prov,
  });
});

app.get('/api/providers/:id/discover-models', (req, res) => {
  const prov = providerConnections.find((p) => p.id === req.params.id || p.providerKey === req.params.id);
  if (!prov) return res.status(404).json({ error: 'Provider not found' });
  const preset = PROVIDER_PRESETS.find((p) => p.providerKey === prov.providerKey);
  const discovered = (preset?.models || []).map((m) => ({
    id: m.modelIdentifier,
    name: m.name,
    isFree: m.isFree,
    context: m.contextWindow,
  }));
  res.json({ provider: prov.name, models: discovered });
});

// Tools routes
app.get('/api/tools', (_req, res) => {
  res.json({ tools: toolsState });
});

app.post('/api/tools/:toolId/test', (req, res) => {
  const tool = toolsState.find((t) => t.id === req.params.toolId);
  if (!tool) return res.status(404).json({ error: 'Tool not found' });
  tool.status = 'connected';
  res.json({ success: true, toolName: tool.name, status: tool.status });
});

// Interactive Rooms & Multiplayer Chat routes
app.get('/api/chat/rooms', (_req, res) => {
  res.json({ rooms: roomsState, currentRoomId: activeRoomId });
});

app.post('/api/chat/rooms', (req, res) => {
  const { name, subtitle, selectedModelIds, executionMode, routerMode } = req.body || {};
  const newRoom: ChatRoom = {
    id: `room_${Date.now()}`,
    name: String(name || 'New Collaboration Room').trim(),
    subtitle: String(subtitle || 'Interactive multi-model workspace').trim(),
    isLive: true,
    selectedModelIds:
      Array.isArray(selectedModelIds) && selectedModelIds.length > 0
        ? selectedModelIds
        : [modelsState.find((m) => m.enabled)?.id || 'gemini-2.5-flash'],
    executionMode: executionMode === 'demo' ? 'demo' : 'real',
    routerMode:
      routerMode === 'broadcast' || routerMode === 'compare_multi' || routerMode === 'sequential'
        ? routerMode
        : 'manual',
    compareMultiEnabled: routerMode === 'compare_multi',
    systemInstruction: 'You are a helpful AI assistant in a collaborative room.',
    temperature: 0.7,
    maxTokens: 2048,
    participants: [
      {
        userId: currentUser.id,
        name: currentUser.name,
        role: 'owner',
        initials: currentUser.initials,
        avatarBg: '#1a73e8',
        isOnline: true,
      },
    ],
    enabledTools: ['code'],
    budget: { total: 100, used: 0, currency: 'USD' },
    whisperMode: false,
    humanApprovalRequired: false,
    unreadCount: 0,
    lastActivity: new Date().toISOString(),
  };
  roomsState.unshift(newRoom);
  messagesByRoom[newRoom.id] = [];
  activeRoomId = newRoom.id;
  logAudit(currentUser.name, 'create_room', newRoom.name);
  res.status(201).json({ room: newRoom });
});

app.patch('/api/chat/rooms/:id', (req, res) => {
  const idx = roomsState.findIndex((r) => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Room not found' });
  roomsState[idx] = {
    ...roomsState[idx],
    ...req.body,
    lastActivity: new Date().toISOString(),
  };
  if (req.body?.id) activeRoomId = roomsState[idx].id;
  res.json({ room: roomsState[idx] });
});

app.get('/api/chat/rooms/:roomId/messages', (req, res) => {
  res.json({ messages: messagesByRoom[req.params.roomId] || [] });
});

app.post('/api/chat/rooms/:roomId/stream', async (req, res) => {
  const { roomId } = req.params;
  const { prompt, modelId, systemInstruction, temperature, maxTokens } = req.body || {};

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  });

  const started = Date.now();
  let fullText = '';

  try {
    for await (const ev of streamFromModel(modelId, String(prompt || ''), {
      systemInstruction,
      temperature,
      maxTokens,
    })) {
      if (ev.error) {
        res.write(`data: ${JSON.stringify({ error: ev.error })}\n\n`);
        res.end();
        return;
      }
      if (ev.delta) {
        fullText += ev.delta;
        res.write(`data: ${JSON.stringify({ delta: ev.delta })}\n\n`);
      }
      if (ev.done) {
        const latencyMs = Date.now() - started;
        const list = (messagesByRoom[roomId] ||= []);
        const model = modelsState.find((m) => m.id === modelId);
        list.push({
          id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          roomId,
          senderType: 'model',
          senderId: modelId,
          senderName: model?.name || modelId,
          modelId,
          modelName: model?.name || modelId,
          providerName: model?.provider || '',
          content: fullText,
          timestamp: new Date().toISOString(),
          isRealApi: true,
          status: 'complete',
          responseTimeMs: latencyMs,
        });
        res.write(`data: ${JSON.stringify({ done: true, latencyMs })}\n\n`);
        res.end();
        return;
      }
    }
    res.end();
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Stream error';
    res.write(`data: ${JSON.stringify({ error: errMsg })}\n\n`);
    res.end();
  }
});

app.post('/api/chat/rooms/:roomId/send', async (req, res) => {
  const { roomId } = req.params;
  const { prompt, targetModelIds, routerMode, systemInstruction, temperature, maxTokens, attachments } =
    req.body || {};
  const room = roomsState.find((r) => r.id === roomId) || roomsState[0];
  const list = (messagesByRoom[roomId] ||= []);

  const attachmentNote =
    Array.isArray(attachments) && attachments.length > 0
      ? `\n\n[Attached files: ${attachments.map((a: any) => a.name).join(', ')}]`
      : '';
  const fullPrompt = `${String(prompt || '')}${attachmentNote}`;

  const userMessage: ChatMessage = {
    id: `msg_u_${Date.now()}`,
    roomId,
    senderType: 'user',
    senderId: currentUser.id,
    senderName: currentUser.name,
    content: String(prompt || ''),
    timestamp: new Date().toISOString(),
    status: 'complete',
    attachments,
  };
  list.push(userMessage);

  const mode = routerMode || room?.routerMode || 'manual';
  const ids: string[] =
    Array.isArray(targetModelIds) && targetModelIds.length > 0
      ? targetModelIds
      : room?.selectedModelIds?.length
      ? room.selectedModelIds
      : [modelsState.find((m) => m.enabled)?.id || 'gemini-2.5-flash'];

  const runSingle = async (mid: string, chainedPrompt: string): Promise<ChatMessage> => {
    const m = modelsState.find((x) => x.id === mid);
    const started = Date.now();
    let text = '';
    let errorMsg = '';
    for await (const ev of streamFromModel(mid, chainedPrompt, {
      systemInstruction: systemInstruction ?? room?.systemInstruction,
      temperature: temperature ?? room?.temperature,
      maxTokens: maxTokens ?? room?.maxTokens,
    })) {
      if (ev.error) errorMsg = ev.error;
      if (ev.delta) text += ev.delta;
    }
    const msg: ChatMessage = {
      id: `msg_m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      roomId,
      senderType: 'model',
      senderId: mid,
      senderName: m?.name || mid,
      modelId: mid,
      modelName: m?.name || mid,
      providerName: m?.provider || '',
      content: errorMsg ? `Error: ${errorMsg}` : text,
      timestamp: new Date().toISOString(),
      isRealApi: !errorMsg,
      isError: Boolean(errorMsg),
      errorMessage: errorMsg || undefined,
      responseTimeMs: Date.now() - started,
      status: errorMsg ? 'error' : 'complete',
    };
    list.push(msg);
    return msg;
  };

  let modelResponses: ChatMessage[] = [];
  if (mode === 'sequential' && ids.length > 1) {
    let contextPrompt = fullPrompt;
    for (const mid of ids) {
      const resp = await runSingle(mid, contextPrompt);
      modelResponses.push(resp);
      if (!resp.isError && resp.content) {
        contextPrompt = `${fullPrompt}\n\nPrevious model (${resp.modelName}) response:\n${resp.content}\n\nBuild upon or refine this response.`;
      }
    }
  } else if (mode === 'broadcast' || mode === 'compare_multi') {
    modelResponses = await Promise.all(ids.map((mid) => runSingle(mid, fullPrompt)));
  } else {
    modelResponses = [await runSingle(ids[0], fullPrompt)];
  }

  if (room) room.lastActivity = new Date().toISOString();

  res.json({
    userMessage,
    modelResponses,
    currentBalance: coinBalance,
    roomBudget: room?.budget || { total: 100, used: 0, currency: 'USD' },
  });
});

// Compare route
app.post('/api/compare', async (req, res) => {
  const { prompt, modelIds } = req.body || {};
  const ids: string[] = Array.isArray(modelIds) ? modelIds : [];
  const results = await Promise.all(
    ids.map(async (mid) => {
      const m = modelsState.find((x) => x.id === mid);
      const started = Date.now();
      let text = '';
      let error = '';
      for await (const ev of streamFromModel(mid, String(prompt || ''))) {
        if (ev.error) error = ev.error;
        if (ev.delta) text += ev.delta;
      }
      return {
        modelId: mid,
        modelName: m?.name || mid,
        provider: m?.provider || '',
        response: error ? `Error: ${error}` : text,
        error: error || null,
        latencyMs: Date.now() - started,
      };
    })
  );
  res.json({ results });
});

// Agents, Files, Tasks, Risks, Usage, Dev & Audit routes
app.get('/api/agents', (_req, res) => res.json({ agents: agentsState }));
app.post('/api/agents', (req, res) => {
  const b = req.body || {};
  const agent: Agent = {
    id: `agent_${Date.now()}`,
    name: String(b.name || 'Custom Agent'),
    category: String(b.category || 'General AI'),
    description: String(b.description || ''),
    avatar: String(b.avatar || 'AG'),
    systemPrompt: String(b.systemPrompt || 'You are a helpful agent.'),
    modelId: String(b.modelId || 'gemini-2.5-flash'),
    temperature: Number(b.temperature ?? 0.7),
    tools: Array.isArray(b.tools) ? b.tools : [],
    knowledgeFiles: Array.isArray(b.knowledgeFiles) ? b.knowledgeFiles : [],
    visibility: b.visibility || 'workspace',
    creator: currentUser.name,
    rating: 5.0,
    usageCount: 0,
  };
  agentsState.unshift(agent);
  res.status(201).json({ agent });
});
app.delete('/api/agents/:id', (req, res) => {
  const idx = agentsState.findIndex((a) => a.id === req.params.id);
  if (idx !== -1) agentsState.splice(idx, 1);
  res.json({ success: true });
});

app.get('/api/files', (_req, res) => res.json({ files: filesState }));
app.post('/api/files', (req, res) => {
  const b = req.body || {};
  const sizeNum = Number(b.size || 0);
  const item: FileItem = {
    id: `file_${Date.now()}`,
    name: String(b.name || 'upload.txt'),
    size: sizeNum,
    sizeFormatted: sizeNum > 1024 ? `${(sizeNum / 1024).toFixed(1)} KB` : `${sizeNum} B`,
    type: String(b.type || 'text/plain'),
    folder: String(b.folder || 'Workspace'),
    uploadDate: new Date().toISOString(),
    processingStatus: 'ready',
    uploadedBy: currentUser.name,
    tags: Array.isArray(b.tags) ? b.tags : ['room'],
  };
  filesState.unshift(item);
  res.status(201).json({ file: item });
});
app.delete('/api/files/:id', (req, res) => {
  const idx = filesState.findIndex((f) => f.id === req.params.id);
  if (idx !== -1) filesState.splice(idx, 1);
  res.json({ success: true });
});

app.get('/api/tasks', (_req, res) => res.json({ tasks: tasksState }));
app.post('/api/tasks', (req, res) => {
  const b = req.body || {};
  const task: TaskItem = {
    id: `task_${Date.now()}`,
    title: String(b.title || 'New Task'),
    description: String(b.description || ''),
    status: b.status || 'backlog',
    priority: b.priority || 'medium',
    assignedTo: b.assignedTo || { type: 'user', id: currentUser.id, name: currentUser.name },
    dueDate: String(b.dueDate || new Date().toISOString().slice(0, 10)),
    roomId: b.roomId || activeRoomId,
    createdAt: new Date().toISOString(),
    activityHistory: [{ action: 'Created', timestamp: new Date().toISOString(), actor: currentUser.name }],
  };
  tasksState.unshift(task);
  res.status(201).json({ task });
});
app.patch('/api/tasks/:id', (req, res) => {
  const idx = tasksState.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Task not found' });
  tasksState[idx] = { ...tasksState[idx], ...req.body };
  res.json({ task: tasksState[idx] });
});

app.get('/api/risks', (_req, res) => res.json({ risks: risksState }));
app.post('/api/risks/:id/approve', (req, res) => {
  const r = risksState.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Risk not found' });
  r.status = 'approved';
  res.json({ risk: r });
});
app.post('/api/risks/:id/reject', (req, res) => {
  const r = risksState.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'Risk not found' });
  r.status = 'rejected';
  res.json({ risk: r });
});

app.get('/api/usage', (_req, res) => {
  const totalMessages = Object.values(messagesByRoom).reduce((acc, arr) => acc + arr.length, 0);
  res.json({
    coinBalance,
    totalMessages,
    roomsCount: roomsState.length,
    connectedProviders: providerConnections.filter((p) => p.connected).length,
    totalProviders: providerConnections.length,
    auditLogs,
  });
});

app.get('/api/dev/files', (_req, res) => {
  const srcDir = path.join(ROOT, 'src');
  const walk = (dir: string, rel = ''): any[] => {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).map((entry) => {
      const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        return { name: entry.name, path: `src/${nextRel}`, type: 'directory', children: walk(full, nextRel) };
      }
      const stat = fs.statSync(full);
      return {
        name: entry.name,
        path: `src/${nextRel}`,
        type: 'file',
        size: stat.size,
        sizeFormatted: `${(stat.size / 1024).toFixed(1)} KB`,
        extension: path.extname(entry.name),
      };
    });
  };
  res.json({ files: walk(srcDir), projectSummary: { name: 'multiplayer-ai', providers: PROVIDER_PRESETS.length } });
});

app.get('/api/dev/file-content', (req, res) => {
  const target = String(req.query.path || '');
  const resolved = path.resolve(ROOT, target);
  if (!resolved.startsWith(ROOT) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    return res.status(400).json({ error: 'Invalid file path' });
  }
  const content = fs.readFileSync(resolved, 'utf8');
  res.json({ content, path: target, size: content.length, lines: content.split('\n').length });
});

app.post('/api/dev/chat', (req, res) => {
  const { prompt, selectedFilePath } = req.body || {};
  res.json({
    message: {
      id: `dev_${Date.now()}`,
      sender: 'assistant',
      content: `Inspected context${selectedFilePath ? ` for ${selectedFilePath}` : ''}. Prompt received: "${String(
        prompt || ''
      )}".`,
      timestamp: new Date().toISOString(),
    },
    buildStatus: { success: true, durationMs: 12, message: 'Workspace ready' },
  });
});

app.get('/api/dev/build-status', (_req, res) => {
  res.json({ success: true, durationMs: 10, message: 'OK', timestamp: new Date().toISOString() });
});

async function startServer() {
  try {
    await getAuthStore();
  } catch (err) {
    console.error('Failed to initialize auth store:', err);
  }

  if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Collaboration Platform running at http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export { app };
export default app;



