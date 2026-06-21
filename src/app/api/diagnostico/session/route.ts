import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/diagnostico/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const id = searchParams.get('id');
  const token = searchParams.get('token');

  if (!id && !token) {
    return NextResponse.json({ error: 'Falta id o token' }, { status: 400 });
  }

  try {
    let sessionRes;
    if (id) {
      sessionRes = await query('SELECT * FROM diagnosis_sessions WHERE id = $1', [id]);
    } else {
      sessionRes = await query('SELECT * FROM diagnosis_sessions WHERE session_token = $1', [token]);
    }

    if (sessionRes.rowCount === 0) {
      return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });
    }

    const session = sessionRes.rows[0];

    // Obtener respuestas
    const answersRes = await query('SELECT * FROM diagnosis_answers WHERE session_id = $1', [session.id]);
    const intelRes = await query('SELECT * FROM diagnosis_market_intelligence WHERE session_id = $1', [session.id]);
    const metricsRes = await query('SELECT * FROM diagnosis_financial_metrics WHERE session_id = $1', [session.id]);
    const projectionsRes = await query('SELECT * FROM diagnosis_roi_projections WHERE session_id = $1', [session.id]);

    return NextResponse.json({
      session,
      answers: answersRes.rows,
      intelligence: intelRes.rowCount > 0 ? intelRes.rows[0] : null,
      metrics: metricsRes.rowCount > 0 ? metricsRes.rows[0] : null,
      projections: projectionsRes.rowCount > 0 ? projectionsRes.rows[0] : null
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Error del servidor', message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'create') {
      const sessionId = `sess-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const sessionToken = `tok-${Math.random().toString(36).substring(2, 15)}`;

      await query(
        `INSERT INTO diagnosis_sessions (id, session_token, current_phase) 
         VALUES ($1, $2, 'phase1_draft')`,
        [sessionId, sessionToken]
      );

      return NextResponse.json({ success: true, sessionId, sessionToken });
    }

    if (action === 'submit_answers') {
      const { sessionId, stepKey, questionText, selectedOption, metadata } = body;
      const answerId = `ans-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      await query(
        `INSERT INTO diagnosis_answers (id, session_id, step_key, question_text, selected_option, metadata)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (session_id, step_key) DO UPDATE SET
           selected_option = EXCLUDED.selected_option,
           metadata = EXCLUDED.metadata,
           created_at = CURRENT_TIMESTAMP`,
        [
          answerId,
          sessionId,
          stepKey,
          questionText,
          selectedOption,
          JSON.stringify(metadata || {})
        ]
      );

      return NextResponse.json({ success: true });
    }

    if (action === 'promote_lead') {
      const { sessionId, email, name, phone, companyName, industry } = body;

      await query(
        `UPDATE diagnosis_sessions
         SET lead_email = $1,
             lead_name = $2,
             lead_phone = $3,
             company_name = $4,
             industry = $5,
             current_phase = 'phase1_completed',
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $6`,
        [email, name, phone, companyName, industry, sessionId]
      );

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Acción no soportada' }, { status: 400 });
  } catch (error: any) {
    console.error('❌ [API Session Error]:', error);
    return NextResponse.json({ error: 'Error del servidor', message: error.message }, { status: 500 });
  }
}
