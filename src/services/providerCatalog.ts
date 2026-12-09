import type { ModelInfo, ProviderConnection } from '../types/index.ts';

export interface ProviderPresetSpec {
  id: string;
  providerKey: string;
  name: string;
  envVarName: string;
  baseUrlEnvVar?: string;
  defaultBaseUrl: string;
  apiFormat: 'openai_compatible' | 'anthropic' | 'gemini' | 'cohere' | 'replicate' | 'ollama' | 'custom';
  authType: 'bearer_key' | 'x_api_key' | 'none_local' | 'custom';
  isLocal?: boolean;
  freeTierAvailable: boolean;
  freeTierDetails: string;
  rateLimits: string;
  docsUrl: string;
  signupUrl: string;
  models: {
    id: string;
    name: string;
    modelIdentifier: string;
    category: ModelInfo['category'];
    description: string;
    contextWindow: string;
    isFree: boolean;
    inputCostPer1k: number;
    outputCostPer1k: number;
    capabilities: string[];
  }[];
}

export const PROVIDER_PRESETS: ProviderPresetSpec[] = [
  {
    id: 'prov_openai',
    providerKey: 'openai',
    name: 'OpenAI',
    envVarName: 'OPENAI_API_KEY',
    defaultBaseUrl: 'https://api.openai.com/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'Paid API billing required.',
    rateLimits: 'Tier-based RPM/TPM',
    docsUrl: 'https://platform.openai.com/docs/api-reference',
    signupUrl: 'https://platform.openai.com/api-keys',
    models: [
      { id: 'gpt-4.1', name: 'GPT-4.1', modelIdentifier: 'gpt-4.1', category: 'General AI', description: 'Flagship general & coding model', contextWindow: '1M', isFree: false, inputCostPer1k: 0.002, outputCostPer1k: 0.008, capabilities: ['Chat', 'Coding', 'Vision', 'Streaming'] },
      { id: 'gpt-4.1-mini', name: 'GPT-4.1 Mini', modelIdentifier: 'gpt-4.1-mini', category: 'General AI', description: 'Fast low-cost general model', contextWindow: '1M', isFree: false, inputCostPer1k: 0.0004, outputCostPer1k: 0.0016, capabilities: ['Chat', 'Coding', 'Streaming'] },
      { id: 'o3-mini', name: 'o3-mini', modelIdentifier: 'o3-mini', category: 'Reasoning', description: 'STEM & multi-step reasoning model', contextWindow: '200K', isFree: false, inputCostPer1k: 0.0011, outputCostPer1k: 0.0044, capabilities: ['Reasoning', 'Math', 'Coding'] },
    ],
  },
  {
    id: 'prov_anthropic',
    providerKey: 'anthropic',
    name: 'Anthropic',
    envVarName: 'ANTHROPIC_API_KEY',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    apiFormat: 'anthropic',
    authType: 'x_api_key',
    freeTierAvailable: false,
    freeTierDetails: 'Paid API credits required.',
    rateLimits: 'Tier-based RPM/TPM',
    docsUrl: 'https://docs.anthropic.com/en/api',
    signupUrl: 'https://console.anthropic.com/settings/keys',
    models: [
      { id: 'claude-3-5-haiku', name: 'Claude Haiku', modelIdentifier: 'claude-3-5-haiku-latest', category: 'General AI', description: 'Fast, compact Claude model', contextWindow: '200K', isFree: false, inputCostPer1k: 0.0008, outputCostPer1k: 0.004, capabilities: ['Chat', 'Coding', 'Streaming'] },
      { id: 'claude-sonnet-4', name: 'Claude Sonnet', modelIdentifier: 'claude-sonnet-4-20250514', category: 'Coding', description: 'Balanced high-intelligence coding & reasoning', contextWindow: '200K', isFree: false, inputCostPer1k: 0.003, outputCostPer1k: 0.015, capabilities: ['Chat', 'Coding', 'Reasoning', 'Streaming'] },
      { id: 'claude-opus-4', name: 'Claude Opus', modelIdentifier: 'claude-opus-4-20250514', category: 'Reasoning', description: 'Deep analysis & complex synthesis', contextWindow: '200K', isFree: false, inputCostPer1k: 0.015, outputCostPer1k: 0.075, capabilities: ['Reasoning', 'Writing', 'Analysis', 'Streaming'] },
    ],
  },
  {
    id: 'prov_gemini',
    providerKey: 'gemini',
    name: 'Google Gemini',
    envVarName: 'GEMINI_API_KEY',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    apiFormat: 'gemini',
    authType: 'bearer_key',
    freeTierAvailable: true,
    freeTierDetails: 'Google AI Studio free tier with rate limits (subject to Google terms).',
    rateLimits: 'Free tier RPM/RPD limits apply',
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    signupUrl: 'https://aistudio.google.com/app/apikey',
    models: [
      { id: 'gemini-2.5-flash', name: 'Gemini Flash', modelIdentifier: 'gemini-2.5-flash', category: 'General AI', description: 'Low-latency multimodal & reasoning model', contextWindow: '1M', isFree: true, inputCostPer1k: 0.00015, outputCostPer1k: 0.0006, capabilities: ['Chat', 'Multimodal', 'Coding', 'Streaming'] },
      { id: 'gemini-2.5-pro', name: 'Gemini Pro', modelIdentifier: 'gemini-2.5-pro', category: 'Reasoning', description: 'High-capability reasoning & large context model', contextWindow: '1M', isFree: false, inputCostPer1k: 0.00125, outputCostPer1k: 0.01, capabilities: ['Reasoning', 'Coding', 'Large Context', 'Streaming'] },
    ],
  },
  {
    id: 'prov_perplexity',
    providerKey: 'perplexity',
    name: 'Perplexity AI',
    envVarName: 'PERPLEXITY_API_KEY',
    defaultBaseUrl: 'https://api.perplexity.ai',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'Paid Sonar API credits required.',
    rateLimits: 'Plan-based RPM',
    docsUrl: 'https://docs.perplexity.ai',
    signupUrl: 'https://www.perplexity.ai/settings/api',
    models: [
      { id: 'sonar', name: 'Sonar', modelIdentifier: 'sonar', category: 'Research', description: 'Web-grounded search & answer model', contextWindow: '128K', isFree: false, inputCostPer1k: 0.001, outputCostPer1k: 0.001, capabilities: ['Web Search', 'Citations', 'Streaming'] },
      { id: 'sonar-pro', name: 'Sonar Pro', modelIdentifier: 'sonar-pro', category: 'Research', description: 'Multi-step search & deeper citations', contextWindow: '200K', isFree: false, inputCostPer1k: 0.003, outputCostPer1k: 0.015, capabilities: ['Web Search', 'Deep Research', 'Streaming'] },
    ],
  },
  {
    id: 'prov_xai',
    providerKey: 'xai',
    name: 'xAI (Grok)',
    envVarName: 'XAI_API_KEY',
    defaultBaseUrl: 'https://api.x.ai/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'API credits required.',
    rateLimits: 'Account RPM/TPM',
    docsUrl: 'https://docs.x.ai',
    signupUrl: 'https://console.x.ai/',
    models: [
      { id: 'grok-3', name: 'Grok 3', modelIdentifier: 'grok-3', category: 'Reasoning', description: 'xAI flagship reasoning & general model', contextWindow: '131K', isFree: false, inputCostPer1k: 0.003, outputCostPer1k: 0.015, capabilities: ['Chat', 'Reasoning', 'Coding', 'Streaming'] },
      { id: 'grok-3-mini', name: 'Grok 3 Mini', modelIdentifier: 'grok-3-mini', category: 'Reasoning', description: 'Compact fast Grok reasoning model', contextWindow: '131K', isFree: false, inputCostPer1k: 0.0003, outputCostPer1k: 0.0005, capabilities: ['Reasoning', 'Fast Inference', 'Streaming'] },
    ],
  },
  {
    id: 'prov_deepseek',
    providerKey: 'deepseek',
    name: 'DeepSeek',
    envVarName: 'DEEPSEEK_API_KEY',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'Low-cost API balance required.',
    rateLimits: 'Account concurrency limits',
    docsUrl: 'https://api-docs.deepseek.com',
    signupUrl: 'https://platform.deepseek.com/api_keys',
    models: [
      { id: 'deepseek-chat', name: 'DeepSeek Chat', modelIdentifier: 'deepseek-chat', category: 'Coding', description: 'General & code generation model', contextWindow: '64K', isFree: false, inputCostPer1k: 0.00028, outputCostPer1k: 0.00042, capabilities: ['Coding', 'Chat', 'Streaming'] },
      { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner', modelIdentifier: 'deepseek-reasoner', category: 'Reasoning', description: 'Chain-of-thought reasoning model', contextWindow: '64K', isFree: false, inputCostPer1k: 0.00055, outputCostPer1k: 0.00219, capabilities: ['Reasoning', 'Math', 'Logic', 'Streaming'] },
    ],
  },
  {
    id: 'prov_mistral',
    providerKey: 'mistral',
    name: 'Mistral AI',
    envVarName: 'MISTRAL_API_KEY',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: true,
    freeTierDetails: 'Rate-limited experiment tier on eligible endpoints.',
    rateLimits: 'Tier-dependent RPS',
    docsUrl: 'https://docs.mistral.ai',
    signupUrl: 'https://console.mistral.ai/api-keys/',
    models: [
      { id: 'mistral-small-latest', name: 'Mistral Small', modelIdentifier: 'mistral-small-latest', category: 'General AI', description: 'Efficient multilingual & chat model', contextWindow: '32K', isFree: true, inputCostPer1k: 0.0002, outputCostPer1k: 0.0006, capabilities: ['Chat', 'Coding', 'Streaming'] },
      { id: 'mistral-large-latest', name: 'Mistral Large', modelIdentifier: 'mistral-large-latest', category: 'Reasoning', description: 'High-accuracy enterprise Mistral model', contextWindow: '128K', isFree: false, inputCostPer1k: 0.002, outputCostPer1k: 0.006, capabilities: ['Reasoning', 'Coding', 'Function Calling', 'Streaming'] },
    ],
  },
  {
    id: 'prov_meta',
    providerKey: 'meta',
    name: 'Meta Llama',
    envVarName: 'META_LLAMA_API_KEY',
    defaultBaseUrl: 'https://api.llama.com/compat/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'API key or open-weight runner (Ollama/Groq/Together) required.',
    rateLimits: 'Endpoint rate limits apply',
    docsUrl: 'https://llama.developer.meta.com/docs',
    signupUrl: 'https://llama.developer.meta.com',
    models: [
      { id: 'llama-4-scout', name: 'Llama 4 Scout', modelIdentifier: 'Llama-4-Scout-17B-16E-Instruct', category: 'Open-source', description: 'MoE open-weight Llama model', contextWindow: '128K', isFree: false, inputCostPer1k: 0.0002, outputCostPer1k: 0.0008, capabilities: ['Open-source', 'Chat', 'Coding', 'Streaming'] },
      { id: 'llama-4-maverick', name: 'Llama 4 Maverick', modelIdentifier: 'Llama-4-Maverick-17B-128E-Instruct', category: 'Open-source', description: 'High-capacity Llama MoE model', contextWindow: '128K', isFree: false, inputCostPer1k: 0.0005, outputCostPer1k: 0.0015, capabilities: ['Open-source', 'Reasoning', 'Coding', 'Streaming'] },
    ],
  },
  {
    id: 'prov_qwen',
    providerKey: 'qwen',
    name: 'Alibaba Qwen',
    envVarName: 'DASHSCOPE_API_KEY',
    defaultBaseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: true,
    freeTierDetails: 'New-account trial quota on DashScope where eligible.',
    rateLimits: 'Model Studio quota limits',
    docsUrl: 'https://www.alibabacloud.com/help/en/model-studio',
    signupUrl: 'https://modelstudio.console.alibabacloud.com',
    models: [
      { id: 'qwen-plus', name: 'Qwen Plus', modelIdentifier: 'qwen-plus', category: 'General AI', description: 'Balanced Qwen model for coding & analysis', contextWindow: '131K', isFree: true, inputCostPer1k: 0.0004, outputCostPer1k: 0.0012, capabilities: ['Chat', 'Coding', 'Multilingual', 'Streaming'] },
      { id: 'qwen-max', name: 'Qwen Max', modelIdentifier: 'qwen-max', category: 'Reasoning', description: 'Top-tier Qwen reasoning & complex tasks', contextWindow: '32K', isFree: false, inputCostPer1k: 0.0016, outputCostPer1k: 0.0064, capabilities: ['Reasoning', 'Coding', 'Analysis', 'Streaming'] },
    ],
  },
  {
    id: 'prov_cohere',
    providerKey: 'cohere',
    name: 'Cohere',
    envVarName: 'COHERE_API_KEY',
    defaultBaseUrl: 'https://api.cohere.com/v2',
    apiFormat: 'cohere',
    authType: 'bearer_key',
    freeTierAvailable: true,
    freeTierDetails: 'Rate-limited trial key for non-production testing.',
    rateLimits: 'Trial rate limits apply',
    docsUrl: 'https://docs.cohere.com',
    signupUrl: 'https://dashboard.cohere.com/api-keys',
    models: [
      { id: 'command-r-plus', name: 'Command R+', modelIdentifier: 'command-r-plus-08-2024', category: 'General AI', description: 'Enterprise RAG & reasoning model', contextWindow: '128K', isFree: false, inputCostPer1k: 0.0025, outputCostPer1k: 0.01, capabilities: ['RAG', 'Chat', 'Streaming'] },
      { id: 'command-r', name: 'Command R', modelIdentifier: 'command-r-08-2024', category: 'General AI', description: 'Fast conversational & retrieval model', contextWindow: '128K', isFree: true, inputCostPer1k: 0.00015, outputCostPer1k: 0.0006, capabilities: ['Chat', 'Retrieval', 'Streaming'] },
    ],
  },
  {
    id: 'prov_azure',
    providerKey: 'azure',
    name: 'Microsoft Azure AI Foundry',
    envVarName: 'AZURE_AI_API_KEY',
    baseUrlEnvVar: 'AZURE_AI_ENDPOINT',
    defaultBaseUrl: '',
    apiFormat: 'openai_compatible',
    authType: 'custom',
    freeTierAvailable: false,
    freeTierDetails: 'Requires Azure AI Foundry resource & deployment.',
    rateLimits: 'Deployment PTU/RPM limits',
    docsUrl: 'https://learn.microsoft.com/azure/ai-foundry/',
    signupUrl: 'https://ai.azure.com',
    models: [
      { id: 'azure-gpt-4o', name: 'Azure GPT-4o Deployment', modelIdentifier: 'gpt-4o', category: 'General AI', description: 'Azure-hosted GPT-4o deployment', contextWindow: '128K', isFree: false, inputCostPer1k: 0.0025, outputCostPer1k: 0.01, capabilities: ['Enterprise', 'Chat', 'Vision', 'Streaming'] },
    ],
  },
  {
    id: 'prov_bedrock',
    providerKey: 'bedrock',
    name: 'Amazon Bedrock',
    envVarName: 'AWS_ACCESS_KEY_ID',
    baseUrlEnvVar: 'BEDROCK_ENDPOINT',
    defaultBaseUrl: '',
    apiFormat: 'custom',
    authType: 'custom',
    freeTierAvailable: false,
    freeTierDetails: 'AWS account & model access required.',
    rateLimits: 'AWS service quotas',
    docsUrl: 'https://docs.aws.amazon.com/bedrock/',
    signupUrl: 'https://console.aws.amazon.com/bedrock/',
    models: [
      { id: 'bedrock-claude-3-7', name: 'Bedrock Claude 3.7 Sonnet', modelIdentifier: 'anthropic.claude-3-7-sonnet-20250219-v1:0', category: 'Coding', description: 'Claude on Amazon Bedrock', contextWindow: '200K', isFree: false, inputCostPer1k: 0.003, outputCostPer1k: 0.015, capabilities: ['Coding', 'Reasoning', 'Streaming'] },
    ],
  },
  {
    id: 'prov_nvidia',
    providerKey: 'nvidia',
    name: 'NVIDIA AI',
    envVarName: 'NVIDIA_API_KEY',
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: true,
    freeTierDetails: 'Rate-limited developer NIM credits via build.nvidia.com.',
    rateLimits: 'Developer RPM limits',
    docsUrl: 'https://docs.api.nvidia.com',
    signupUrl: 'https://build.nvidia.com',
    models: [
      { id: 'nemotron-super-49b', name: 'Nemotron Super 49B', modelIdentifier: 'nvidia/llama-3.3-nemotron-super-49b-v1', category: 'Reasoning', description: 'NVIDIA reasoning model via NIM', contextWindow: '128K', isFree: true, inputCostPer1k: 0, outputCostPer1k: 0, capabilities: ['Reasoning', 'Coding', 'Streaming'] },
    ],
  },
  {
    id: 'prov_huggingface',
    providerKey: 'huggingface',
    name: 'Hugging Face',
    envVarName: 'HUGGINGFACE_API_KEY',
    defaultBaseUrl: 'https://router.huggingface.co/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: true,
    freeTierDetails: 'Free tier / monthly credits on eligible serverless & free models.',
    rateLimits: 'HF Inference limits',
    docsUrl: 'https://huggingface.co/docs/inference-providers',
    signupUrl: 'https://huggingface.co/settings/tokens',
    models: [
      { id: 'hf-qwen-72b', name: 'HF Qwen 2.5 72B', modelIdentifier: 'Qwen/Qwen2.5-72B-Instruct', category: 'Open-source', description: 'Open-weights Qwen via HF Router', contextWindow: '128K', isFree: true, inputCostPer1k: 0, outputCostPer1k: 0, capabilities: ['Open-source', 'Chat', 'Streaming'] },
    ],
  },
  {
    id: 'prov_openrouter',
    providerKey: 'openrouter',
    name: 'OpenRouter',
    envVarName: 'OPENROUTER_API_KEY',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: true,
    freeTierDetails: 'Supports :free rate-limited models and pay-as-you-go routing.',
    rateLimits: 'Free model RPM/RPD caps apply',
    docsUrl: 'https://openrouter.ai/docs',
    signupUrl: 'https://openrouter.ai/keys',
    models: [
      { id: 'openrouter-free', name: 'OpenRouter Free Router', modelIdentifier: 'openrouter/free', category: 'General AI', description: 'Free-tier routed model when available', contextWindow: '128K', isFree: true, inputCostPer1k: 0, outputCostPer1k: 0, capabilities: ['Free Tier', 'Multi-Model', 'Streaming'] },
      { id: 'or-claude-sonnet-4', name: 'OpenRouter Claude Sonnet 4', modelIdentifier: 'anthropic/claude-sonnet-4', category: 'Coding', description: 'Claude Sonnet routed through OpenRouter', contextWindow: '200K', isFree: false, inputCostPer1k: 0.003, outputCostPer1k: 0.015, capabilities: ['Coding', 'Reasoning', 'Streaming'] },
    ],
  },
  {
    id: 'prov_together',
    providerKey: 'together',
    name: 'Together AI',
    envVarName: 'TOGETHER_API_KEY',
    defaultBaseUrl: 'https://api.together.xyz/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'API credits required.',
    rateLimits: 'Tier RPM/TPM',
    docsUrl: 'https://docs.together.ai',
    signupUrl: 'https://api.together.xyz/settings/api-keys',
    models: [
      { id: 'together-llama-3-1-8b', name: 'Together Llama 3.1 8B Turbo', modelIdentifier: 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo', category: 'Open-source', description: 'Fast open-weights inference', contextWindow: '128K', isFree: false, inputCostPer1k: 0.00018, outputCostPer1k: 0.00018, capabilities: ['Open-source', 'Fast', 'Streaming'] },
    ],
  },
  {
    id: 'prov_fireworks',
    providerKey: 'fireworks',
    name: 'Fireworks AI',
    envVarName: 'FIREWORKS_API_KEY',
    defaultBaseUrl: 'https://api.fireworks.ai/inference/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'Trial credits or paid billing.',
    rateLimits: 'Account RPM limits',
    docsUrl: 'https://docs.fireworks.ai',
    signupUrl: 'https://fireworks.ai/account/api-keys',
    models: [
      { id: 'fireworks-deepseek-r1', name: 'Fireworks DeepSeek R1', modelIdentifier: 'accounts/fireworks/models/deepseek-r1', category: 'Reasoning', description: 'High-throughput DeepSeek R1', contextWindow: '128K', isFree: false, inputCostPer1k: 0.003, outputCostPer1k: 0.008, capabilities: ['Reasoning', 'Coding', 'Streaming'] },
    ],
  },
  {
    id: 'prov_groq',
    providerKey: 'groq',
    name: 'Groq',
    envVarName: 'GROQ_API_KEY',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: true,
    freeTierDetails: 'Free developer tier with rate limits.',
    rateLimits: 'Free tier RPM/TPM limits apply',
    docsUrl: 'https://console.groq.com/docs',
    signupUrl: 'https://console.groq.com/keys',
    models: [
      { id: 'groq-llama-3-3-70b', name: 'Groq Llama 3.3 70B', modelIdentifier: 'llama-3.3-70b-versatile', category: 'General AI', description: 'Ultra-low-latency LPU inference', contextWindow: '128K', isFree: true, inputCostPer1k: 0.00059, outputCostPer1k: 0.00079, capabilities: ['Ultra-Fast', 'Chat', 'Coding', 'Streaming'] },
    ],
  },
  {
    id: 'prov_cerebras',
    providerKey: 'cerebras',
    name: 'Cerebras',
    envVarName: 'CEREBRAS_API_KEY',
    defaultBaseUrl: 'https://api.cerebras.ai/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: true,
    freeTierDetails: 'Free developer tier with rate limits.',
    rateLimits: 'Free tier RPM/TPM limits apply',
    docsUrl: 'https://inference-docs.cerebras.ai',
    signupUrl: 'https://cloud.cerebras.ai',
    models: [
      { id: 'cerebras-qwen-3-32b', name: 'Cerebras Qwen 3 32B', modelIdentifier: 'qwen-3-32b', category: 'Reasoning', description: 'High-speed wafer-scale inference', contextWindow: '32K', isFree: true, inputCostPer1k: 0, outputCostPer1k: 0, capabilities: ['High-Speed', 'Reasoning', 'Streaming'] },
    ],
  },
  {
    id: 'prov_deepinfra',
    providerKey: 'deepinfra',
    name: 'DeepInfra',
    envVarName: 'DEEPINFRA_API_KEY',
    defaultBaseUrl: 'https://api.deepinfra.com/v1/openai',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'Pay-as-you-go token pricing.',
    rateLimits: 'Account concurrency limits',
    docsUrl: 'https://deepinfra.com/docs',
    signupUrl: 'https://deepinfra.com/dash',
    models: [
      { id: 'deepinfra-qwen-coder-32b', name: 'DeepInfra Qwen 2.5 Coder 32B', modelIdentifier: 'Qwen/Qwen2.5-Coder-32B-Instruct', category: 'Coding', description: 'Code-focused open model', contextWindow: '32K', isFree: false, inputCostPer1k: 0.00007, outputCostPer1k: 0.00014, capabilities: ['Coding', 'Streaming'] },
    ],
  },
  {
    id: 'prov_ai21',
    providerKey: 'ai21',
    name: 'AI21',
    envVarName: 'AI21_API_KEY',
    defaultBaseUrl: 'https://api.ai21.com/studio/v1',
    apiFormat: 'openai_compatible',
    authType: 'bearer_key',
    freeTierAvailable: false,
    freeTierDetails: 'Studio API key required.',
    rateLimits: 'Plan RPM/TPM',
    docsUrl: 'https://docs.ai21.com',
    signupUrl: 'https://studio.ai21.com/account/api-key',
    models: [
      { id: 'jamba-1-5-mini', name: 'AI21 Jamba 1.5 Mini', modelIdentifier: 'jamba-1.5-mini', category: 'General AI', description: 'SSM-Transformer hybrid model', contextWindow: '256K', isFree: false, inputCostPer1k: 0.0002, outputCostPer1k: 0.0004, capabilities: ['Long Context', 'Chat', 'Streaming'] },
    ],
  },
  {
    id: 'prov_ollama',
    providerKey: 'ollama',
    name: 'Ollama (Local)',
    envVarName: 'OLLAMA_BASE_URL',
    defaultBaseUrl: 'http://localhost:11434',
    apiFormat: 'ollama',
    authType: 'none_local',
    isLocal: true,
    freeTierAvailable: true,
    freeTierDetails: 'Runs locally on your own machine with no per-token API fees.',
    rateLimits: 'Bound to local hardware',
    docsUrl: 'https://github.com/ollama/ollama',
    signupUrl: 'https://ollama.com/download',
    models: [
      { id: 'ollama-llama3-2', name: 'Ollama Llama 3.2 (Local)', modelIdentifier: 'llama3.2', category: 'Open-source', description: 'Local Ollama model', contextWindow: '128K', isFree: true, inputCostPer1k: 0, outputCostPer1k: 0, capabilities: ['Local', 'Private', 'Streaming'] },
      { id: 'ollama-deepseek-r1-8b', name: 'Ollama DeepSeek R1 8B (Local)', modelIdentifier: 'deepseek-r1:8b', category: 'Reasoning', description: 'Local reasoning model via Ollama', contextWindow: '64K', isFree: true, inputCostPer1k: 0, outputCostPer1k: 0, capabilities: ['Local', 'Reasoning', 'Streaming'] },
    ],
  },
];

export function buildCatalogModels(
  providers: ProviderConnection[],
  existingModels: ModelInfo[] = []
): ModelInfo[] {
  const byKey = new Map(providers.map((p) => [p.providerKey, p]));
  const existingById = new Map(existingModels.map((m) => [m.id, m]));
  const generated: ModelInfo[] = [];

  for (const preset of PROVIDER_PRESETS) {
    const prov = byKey.get(preset.providerKey);
    const connected = preset.isLocal ? true : Boolean(prov?.connected);
    const enabled = prov ? prov.connected || Boolean(preset.isLocal) : Boolean(preset.isLocal);

    for (const m of preset.models) {
      const prev = existingById.get(m.id);
      const tier: ModelInfo['tier'] = preset.isLocal ? 'local' : m.isFree ? 'free' : 'paid';
      generated.push({
        id: m.id,
        name: prev?.name || m.name,
        provider: preset.name,
        providerKey: preset.providerKey,
        modelIdentifier: prev?.modelIdentifier || m.modelIdentifier,
        category: prev?.category || m.category,
        description: prev?.description || m.description,
        capabilities: m.capabilities,
        inputTypes: ['text'],
        outputTypes: ['text'],
        contextWindow: m.contextWindow,
        costPer1kTokens: { input: m.inputCostPer1k, output: m.outputCostPer1k },
        isFree: m.isFree || Boolean(preset.isLocal),
        tier,
        freeTierEligibility: preset.freeTierDetails,
        connected,
        enabled: prev?.enabled ?? enabled,
        isFavorite: prev?.isFavorite ?? false,
        avatarBg: prev?.avatarBg || '#1a73e8',
        accentColor: prev?.accentColor || '#1a73e8',
        iconName: prev?.iconName || preset.providerKey,
        isCustom: prev?.isCustom ?? false,
        requiresKey: !preset.isLocal && preset.authType !== 'none_local',
        statusMessage: connected
          ? 'Ready'
          : preset.isLocal
          ? 'Local endpoint ready'
          : `Requires ${preset.envVarName}`,
      });
    }
  }

  return generated;
}
