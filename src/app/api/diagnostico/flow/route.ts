import { NextRequest } from 'next/server';
import { query } from '@/lib/diagnostico/db';
import { executeResearchWithFallback } from '@/lib/diagnostico/fallbacks';
import { calculateROI } from '@/lib/diagnostico/roiEngine';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();
  const searchParams = req.nextUrl.searchParams;
  const sessionId = searchParams.get('sessionId');

  if (!sessionId) {
    return new Response(JSON.stringify({ error: 'Falta el parámetro sessionId' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Crear el Stream para Server-Sent Events (SSE)
  const customStream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: any) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      try {
        console.log(`🚀 [SSE] Iniciando flujo de diagnóstico para sesión: ${sessionId}`);

        // 1. Obtener datos de la sesión de la base de datos
        const sessionRes = await query(
          'SELECT * FROM diagnosis_sessions WHERE id = $1',
          [sessionId]
        );

        if (sessionRes.rowCount === 0) {
          sendEvent('error', { message: 'Sesión no encontrada en la base de datos.' });
          controller.close();
          return;
        }

        const session = sessionRes.rows[0];
        const industry = session.industry || 'default_professional_services';
        const companyName = session.company_name || 'Empresa Prospecto';

        // 2. Obtener las respuestas asociadas a la sesión
        const answersRes = await query(
          'SELECT * FROM diagnosis_answers WHERE session_id = $1',
          [sessionId]
        );
        const answers = answersRes.rows;

        // --- EVENTO 1: Router Agent ---
        sendEvent('status', { message: 'Clasificando sector y estructurando preguntas clave...' });
        await new Promise(resolve => setTimeout(resolve, 1500)); // Simular procesamiento de LLM

        // Generar queries dinámicas de búsqueda basadas en el sector
        const searchQueries = [
          `salarios promedio profesionales ${industry} Mexico`,
          `cuellos de botella operacionales empresas ${industry}`,
          `costos de software y automatizacion en ${industry}`
        ];

        const routerData = {
          subindustry: `${industry}_specialized`,
          dynamicQuestions: [
            `¿Qué porcentaje de horas semanales destina el personal de ${companyName} a tareas administrativas y cobros?`,
            `¿Cómo consolidan actualmente el estatus de proyectos e informes internos?`
          ],
          searchQueries
        };
        sendEvent('questions', routerData);

        // --- EVENTO 2: Research Agent (con Fallback y Circuit Breaker) ---
        sendEvent('status', { message: 'Investigando salarios y cuellos de botella en la web...' });
        
        // Ejecutar búsqueda (toma datos locales si no hay API keys de Tavily o si falla)
        const researchData = await executeResearchWithFallback(industry, searchQueries);
        
        // Guardar inteligencia de mercado en la base de datos
        const intelId = `intel-${Date.now()}`;
        await query(
          `INSERT INTO diagnosis_market_intelligence 
           (id, session_id, sources, industry_bottlenecks, competitors_identified, market_average_salaries, raw_agent_log)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (session_id) DO UPDATE SET
             sources = EXCLUDED.sources,
             industry_bottlenecks = EXCLUDED.industry_bottlenecks,
             competitors_identified = EXCLUDED.competitors_identified,
             market_average_salaries = EXCLUDED.market_average_salaries,
             raw_agent_log = EXCLUDED.raw_agent_log`,
          [
            intelId,
            sessionId,
            JSON.stringify(researchData.sources),
            JSON.stringify(researchData.industry_bottlenecks),
            JSON.stringify(researchData.competitors_identified),
            JSON.stringify(researchData.market_average_salaries),
            'Ejecución exitosa del agente de investigación web.'
          ]
        );

        sendEvent('research_data', researchData);
        await new Promise(resolve => setTimeout(resolve, 1500));

        // --- EVENTO 3: Motor Determinista de ROI & Puntuación ---
        sendEvent('status', { message: 'Calculando retorno de inversión de automatizaciones...' });

        // Determinar métricas financieras básicas en base a respuestas o valores típicos del sector
        // Si no existen métricas en DB, crear unas razonables estimadas para la Fase 1
        const monthlyHours = 120; // Estimación base
        const manualPercentage = 35; // Estimación base
        const hourlySalary = 200; // Pesos MXN promedio por hora
        const annualSoftware = 12000;
        const solutionCost = 35000; // Costo estimado de solución aiLearning

        // Insertar métricas financieras estimadas iniciales si no existen
        const metricsId = `metrics-${Date.now()}`;
        await query(
          `INSERT INTO diagnosis_financial_metrics 
           (id, session_id, monthly_operational_hours, manual_process_percentage, average_hourly_salary, annual_software_spend, lead_volume_monthly, conversion_rate)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (session_id) DO NOTHING`,
          [metricsId, sessionId, monthlyHours, manualPercentage, hourlySalary, annualSoftware, 10, 15.0]
        );

        // Calcular ROI
        const projections = calculateROI({
          monthlyOperationalHours: monthlyHours,
          manualProcessPercentage: manualPercentage,
          averageHourlySalary: hourlySalary,
          annualSoftwareSpend: annualSoftware,
          solutionCost
        });

        // Guardar proyecciones de ROI en DB
        const roiId = `roi-${Date.now()}`;
        await query(
          `INSERT INTO diagnosis_roi_projections 
           (id, session_id, implementation_cost, yearly_savings_conservative, yearly_savings_expected, yearly_savings_optimistic, payback_months, five_year_net_benefit)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (session_id) DO UPDATE SET
             implementation_cost = EXCLUDED.implementation_cost,
             yearly_savings_conservative = EXCLUDED.yearly_savings_conservative,
             yearly_savings_expected = EXCLUDED.yearly_savings_expected,
             yearly_savings_optimistic = EXCLUDED.yearly_savings_optimistic,
             payback_months = EXCLUDED.payback_months,
             five_year_net_benefit = EXCLUDED.five_year_net_benefit`,
          [
            roiId,
            sessionId,
            solutionCost,
            projections.yearlySavingsConservative,
            projections.yearlySavingsExpected,
            projections.yearlySavingsOptimistic,
            projections.paybackMonths,
            projections.fiveYearNetBenefitExpected
          ]
        );

        // Calcular Score de cualificación comercial
        // Regla: si el ahorro anual esperado supera el costo de la solución, y tienen cuellos de botella severos
        let score = 50;
        if (projections.yearlySavingsExpected > solutionCost) {
          score += 25;
        }
        if (researchData.industry_bottlenecks.length > 0) {
          score += 15;
        }
        // Ajustar según el tamaño estimado de la empresa u otras respuestas
        if (answers.length > 0) {
          score += Math.min(answers.length * 5, 10);
        }
        score = Math.min(score, 100);

        // Actualizar score en diagnosis_sessions
        await query(
          `UPDATE diagnosis_sessions 
           SET qualification_score = $1, 
               current_phase = 'phase1_completed',
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [score, sessionId]
        );

        sendEvent('calculations', { projections, score });
        await new Promise(resolve => setTimeout(resolve, 500));

        sendEvent('status', { message: 'Diagnóstico completado con éxito.' });
        controller.close();

      } catch (streamError: any) {
        console.error('❌ [SSE Error] Error en stream de eventos:', streamError);
        sendEvent('error', { message: streamError.message || 'Error interno en la ejecución del flujo' });
        controller.close();
      }
    }
  });

  return new Response(customStream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    }
  });
}
