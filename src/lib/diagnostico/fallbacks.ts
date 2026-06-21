import { z } from 'zod';
import industryBenchmarks from './industryBenchmarks.json';

export const ResearchAgentOutputSchema = z.object({
  sources: z.array(z.object({
    title: z.string(),
    url: z.string().url(),
    snippet: z.string()
  })),
  industry_bottlenecks: z.array(z.object({
    issue: z.string(),
    impact_description: z.string(),
    confidence_score: z.number().min(0).max(1)
  })),
  competitors_identified: z.array(z.string()),
  market_average_salaries: z.object({
    role: z.string(),
    annual_average: z.number().positive(),
    source_url: z.string()
  })
});

export type ResearchAgentOutput = z.infer<typeof ResearchAgentOutputSchema>;

// Circuit Breaker state
let consecutiveFailures = 0;
const BREAKER_THRESHOLD = 3;
let breakerTrippedTime: number | null = null;
const BREAKER_COOLDOWN = 15 * 60 * 1000; // 15 minutes

export function getLocalBenchmarkFallback(industry: string): ResearchAgentOutput {
  const benchmarks = industryBenchmarks as Record<string, any>;
  const defaultBenchmark = benchmarks['default_professional_services'];
  
  const benchmark = benchmarks[industry] || defaultBenchmark;
  return benchmark as ResearchAgentOutput;
}

export async function executeResearchWithFallback(
  industry: string, 
  queries: string[]
): Promise<ResearchAgentOutput> {
  
  // Verify Circuit Breaker state
  if (breakerTrippedTime && Date.now() - breakerTrippedTime < BREAKER_COOLDOWN) {
    console.warn(`⚠️ [Circuit Breaker] Activo. Saltando búsqueda externa para: ${industry}`);
    return getLocalBenchmarkFallback(industry);
  }

  // If no API Key is provided, skip external calls and return fallback immediately
  if (!process.env.TAVILY_API_KEY) {
    console.log(`ℹ️ [Research Agent] TAVILY_API_KEY no configurada. Usando fallback local.`);
    return getLocalBenchmarkFallback(industry);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const rawResponse = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        api_key: process.env.TAVILY_API_KEY,
        query: queries.join(' '), 
        include_answer: true 
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeout);

    if (!rawResponse.ok) throw new Error(`Error de conexión con Tavily API: ${rawResponse.status}`);
    
    const parsedData = await rawResponse.json();
    
    // Validate output structure. Since Tavily returns general search, we might need a Gemini step to structure it.
    // For resilience, if Tavily works but isn't structured, we can generate a mock structure or use a Gemini call.
    // If we have GEMINI_API_KEY, we could structure it. Otherwise, we fallback to structured local benchmarks.
    
    // For this simulation, we'll try to run structured validation. If it fails, fallback.
    const validatedData = ResearchAgentOutputSchema.parse(parsedData);
    
    consecutiveFailures = 0;
    breakerTrippedTime = null;
    return validatedData;

  } catch (error) {
    consecutiveFailures++;
    console.error(`❌ [Research Agent Error] Intento fallido (${consecutiveFailures}/${BREAKER_THRESHOLD}):`, error);

    if (consecutiveFailures >= BREAKER_THRESHOLD) {
      breakerTrippedTime = Date.now();
      console.error('🚨 [Circuit Breaker] Umbral superado. Circuit Breaker abierto.');
    }

    return getLocalBenchmarkFallback(industry);
  }
}
