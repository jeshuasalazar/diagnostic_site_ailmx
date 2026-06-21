import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query } from '@/lib/diagnostico/db';
import { calculateROI } from '@/lib/diagnostico/roiEngine';

const ROIPostSchema = z.object({
  sessionId: z.string().uuid(),
  monthlyOperationalHours: z.number().int().positive(),
  manualProcessPercentage: z.number().min(0).max(100),
  averageHourlySalary: z.number().positive(),
  annualSoftwareSpend: z.number().nonnegative(),
  solutionCost: z.number().positive()
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = ROIPostSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: 'Datos de entrada inválidos', details: result.error.format() }, { status: 400 });
    }

    const {
      sessionId,
      monthlyOperationalHours,
      manualProcessPercentage,
      averageHourlySalary,
      annualSoftwareSpend,
      solutionCost
    } = result.data;

    // 1. Verificar si la sesión existe
    const sessionRes = await query('SELECT * FROM diagnosis_sessions WHERE id = $1', [sessionId]);
    if (sessionRes.rowCount === 0) {
      return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });
    }

    // 2. Guardar o actualizar las métricas financieras (Fase 2)
    const metricsId = `metrics-${Date.now()}`;
    await query(
      `INSERT INTO diagnosis_financial_metrics 
       (id, session_id, monthly_operational_hours, manual_process_percentage, average_hourly_salary, annual_software_spend)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (session_id) DO UPDATE SET
         monthly_operational_hours = EXCLUDED.monthly_operational_hours,
         manual_process_percentage = EXCLUDED.manual_process_percentage,
         average_hourly_salary = EXCLUDED.average_hourly_salary,
         annual_software_spend = EXCLUDED.annual_software_spend,
         created_at = CURRENT_TIMESTAMP`,
      [
        metricsId,
        sessionId,
        monthlyOperationalHours,
        manualProcessPercentage,
        averageHourlySalary,
        annualSoftwareSpend
      ]
    );

    // 3. Calcular proyecciones reales detalladas
    const projections = calculateROI({
      monthlyOperationalHours,
      manualProcessPercentage,
      averageHourlySalary,
      annualSoftwareSpend,
      solutionCost
    });

    // 4. Guardar o actualizar proyecciones de ROI en DB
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
         five_year_net_benefit = EXCLUDED.five_year_net_benefit,
         calculated_at = CURRENT_TIMESTAMP`,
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

    // 5. Actualizar la fase de la sesión a completada total
    await query(
      `UPDATE diagnosis_sessions 
       SET current_phase = 'phase2_completed',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [sessionId]
    );

    return NextResponse.json({
      success: true,
      metrics: {
        monthlyOperationalHours,
        manualProcessPercentage,
        averageHourlySalary,
        annualSoftwareSpend
      },
      projections
    });

  } catch (error: any) {
    console.error('❌ [API ROI Error]:', error);
    return NextResponse.json({ error: 'Error interno del servidor', message: error.message }, { status: 500 });
  }
}
