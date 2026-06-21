"use client";

import React, { useState, useEffect } from 'react';
import { calculateROI } from '@/lib/diagnostico/roiEngine';
import { ArrowLeft, Save, TrendingUp, DollarSign, Clock, ShieldCheck, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface PageProps {
  params: Promise<{ session_id: string }>;
}

export default function ConsultoriaSessionPage({ params }: PageProps) {
  const { session_id: sessionId } = React.use(params);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Lead information
  const [lead, setLead] = useState<any>(null);
  const [answers, setAnswers] = useState<any[]>([]);
  const [intel, setIntel] = useState<any>(null);

  // Financial inputs (State)
  const [hours, setHours] = useState(160);
  const [manualPct, setManualPct] = useState(40);
  const [hourlySalary, setHourlySalary] = useState(250);
  const [softwareSpend, setSoftwareSpend] = useState(15000);
  const [solutionCost, setSolutionCost] = useState(45000);

  // Projections
  const [projections, setProjections] = useState<any>(null);

  // Load session data
  useEffect(() => {
    fetch(`/api/diagnostico/session?id=${sessionId}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) throw new Error(data.error);

        setLead(data.session);
        setAnswers(data.answers || []);
        setIntel(data.intelligence || null);

        // Prepopulate metrics if they exist in DB
        if (data.metrics) {
          setHours(data.metrics.monthly_operational_hours);
          setManualPct(data.metrics.manual_process_percentage);
          setAverageSalary(data.metrics.average_hourly_salary);
          setSoftwareSpend(data.metrics.annual_software_spend);
        }
        if (data.projections) {
          setSolutionCost(data.projections.implementation_cost || 45000);
        }
        
        setLoading(false);
      })
      .catch(err => {
        setError(err.message || 'Error al cargar sesión');
        setLoading(false);
      });
  }, [sessionId]);

  // Recalculate projections on input change locally
  useEffect(() => {
    const calculated = calculateROI({
      monthlyOperationalHours: hours,
      manualProcessPercentage: manualPct,
      averageHourlySalary: hourlySalary,
      annualSoftwareSpend: softwareSpend,
      solutionCost
    });
    setProjections(calculated);
  }, [hours, manualPct, hourlySalary, softwareSpend, solutionCost]);

  // Helper to change salary safely (to bypass typescript issues)
  const setAverageSalary = (val: number) => {
    setHourlySalary(val);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch('/api/diagnostico/roi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          monthlyOperationalHours: hours,
          manualProcessPercentage: manualPct,
          averageHourlySalary: hourlySalary,
          annualSoftwareSpend: softwareSpend,
          solutionCost
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al guardar métricas');

      setSuccessMsg('Métricas de ROI y auditoría guardadas correctamente.');
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error al guardar.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[rgb(var(--color-paper))] p-12 flex items-center justify-center">
        <div className="text-center font-mono text-xs uppercase tracking-wider text-[rgb(var(--color-mute))] animate-pulse">
          Cargando expediente del lead...
        </div>
      </div>
    );
  }

  if (error && !lead) {
    return (
      <div className="min-h-screen bg-[rgb(var(--color-paper))] p-12 flex items-center justify-center">
        <div className="text-center p-6 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl font-mono">
          ⚠️ {error}
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[rgb(var(--color-paper))] text-[rgb(var(--color-ink))] font-sans p-6 md:p-12">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Back Link & Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono text-[rgb(var(--color-mute))] uppercase">Entorno Consultores</span>
              <ChevronRight className="h-3 w-3 text-[rgb(var(--color-mute))]" />
              <span className="text-xs font-mono text-[rgb(var(--color-ai-blue))] uppercase">Auditoría Avanzada</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[rgb(var(--color-ink))]">
              Expediente: {lead?.company_name || 'Prospecto'}
            </h1>
          </div>
          
          <button 
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 bg-[rgb(var(--color-ai-blue))] text-white font-medium rounded-xl text-sm transition-transform active:scale-98 hover:bg-[rgb(var(--color-ai-blue-deep))] flex items-center space-x-2 disabled:opacity-50 shrink-0"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Guardando...' : 'Finalizar y Guardar'}</span>
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-mono">
            ⚠️ {error}
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl font-mono">
            ✅ {successMsg}
          </div>
        )}

        {/* main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Column 1: Lead Profile & Answers */}
          <div className="space-y-6 lg:col-span-1">
            
            {/* Info Card */}
            <div className="bg-white border border-[rgb(var(--color-line))] rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-display text-lg font-bold border-b border-[rgb(var(--color-line-soft))] pb-3">
                Datos del Lead
              </h3>
              
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-[10px] font-mono text-[rgb(var(--color-mute))] uppercase">Contacto</p>
                  <p className="font-semibold">{lead?.lead_name}</p>
                  <p className="text-xs text-[rgb(var(--color-mute))]">{lead?.lead_email}</p>
                  <p className="text-xs text-[rgb(var(--color-mute))]">{lead?.lead_phone}</p>
                </div>
                <div>
                  <p className="text-[10px] font-mono text-[rgb(var(--color-mute))] uppercase">Sector</p>
                  <p className="font-semibold capitalize">{lead?.industry?.replace('_', ' ')}</p>
                </div>
                <div>
                  <p className="text-[10px] font-mono text-[rgb(var(--color-mute))] uppercase">Score Cualificación Inicial</p>
                  <span className="inline-block mt-1 font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[rgb(var(--color-ai-blue-soft))] text-[rgb(var(--color-ai-blue-deep))]">
                    {lead?.qualification_score}/100
                  </span>
                </div>
              </div>
            </div>

            {/* Answer History */}
            <div className="bg-white border border-[rgb(var(--color-line))] rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-display text-lg font-bold border-b border-[rgb(var(--color-line-soft))] pb-3">
                Respuestas Autodiagnóstico
              </h3>
              
              {answers.length > 0 ? (
                <div className="space-y-4">
                  {answers.map((ans, idx) => (
                    <div key={idx} className="space-y-1">
                      <p className="text-xs font-medium text-[rgb(var(--color-mute))]">{ans.question_text}</p>
                      <p className="text-sm font-semibold text-[rgb(var(--color-ink))]">{ans.selected_option}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[rgb(var(--color-mute))]">No se registraron respuestas dinámicas.</p>
              )}
            </div>

          </div>

          {/* Column 2: Inputs Form */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Financial Calculator Inputs */}
            <div className="bg-white border border-[rgb(var(--color-line))] rounded-3xl p-6 shadow-sm space-y-6">
              <h3 className="font-display text-lg font-bold border-b border-[rgb(var(--color-line-soft))] pb-3">
                Parámetros Financieros (Fase 2)
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">
                    Horas Operativas al Mes
                  </label>
                  <input 
                    type="number" 
                    value={hours}
                    onChange={e => setHours(Number(e.target.value))}
                    className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))]"
                  />
                  <p className="text-[10px] text-[rgb(var(--color-mute))] mt-1">Horas totales dedicadas por el staff.</p>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">
                    % Tiempo en Tareas Repetitivas ({manualPct}%)
                  </label>
                  <input 
                    type="range" 
                    min="0" 
                    max="100"
                    value={manualPct}
                    onChange={e => setManualPct(Number(e.target.value))}
                    className="w-full h-2 bg-[rgb(var(--color-cloud))] rounded-lg appearance-none cursor-pointer accent-[rgb(var(--color-ai-blue))]"
                  />
                  <p className="text-[10px] text-[rgb(var(--color-mute))] mt-1">Porcentaje del tiempo perdido en manualidades.</p>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">
                    Salario Promedio por Hora (MXN)
                  </label>
                  <input 
                    type="number" 
                    value={hourlySalary}
                    onChange={e => setAverageSalary(Number(e.target.value))}
                    className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))]"
                  />
                  <p className="text-[10px] text-[rgb(var(--color-mute))] mt-1">Costo total por hora de un colaborador.</p>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">
                    Gasto Anual en Software (MXN)
                  </label>
                  <input 
                    type="number" 
                    value={softwareSpend}
                    onChange={e => setSoftwareSpend(Number(e.target.value))}
                    className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))]"
                  />
                  <p className="text-[10px] text-[rgb(var(--color-mute))] mt-1">Costo anual en herramientas reemplazables.</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">
                    Costo Cotizado de Solución aiLearning (MXN)
                  </label>
                  <input 
                    type="number" 
                    value={solutionCost}
                    onChange={e => setSolutionCost(Number(e.target.value))}
                    className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))]"
                  />
                  <p className="text-[10px] text-[rgb(var(--color-mute))] mt-1">Inversión cotizada del proyecto de automatización.</p>
                </div>
              </div>
            </div>

            {/* Calculations / Real-time Projections */}
            {projections && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Conservative Scenario */}
                <div className="bg-white border border-[rgb(var(--color-line))] rounded-3xl p-5 shadow-sm space-y-2 border-l-4 border-l-[rgb(var(--color-mute))]">
                  <span className="font-mono text-[10px] uppercase text-[rgb(var(--color-mute))] font-semibold">Escenario Conservador</span>
                  <p className="text-2xl font-bold text-[rgb(var(--color-ink))]">
                    ${projections.yearlySavingsConservative.toLocaleString()} MXN
                  </p>
                  <p className="text-[11px] text-[rgb(var(--color-mute))]">
                    Ahorro anual estimado (20% eficiencia).
                  </p>
                  <p className="text-[10px] font-mono font-semibold pt-1 text-slate-500">
                    Beneficio 5A: ${projections.fiveYearNetBenefitConservative.toLocaleString()} MXN
                  </p>
                </div>

                {/* Expected Scenario */}
                <div className="bg-white border border-[rgb(var(--color-line))] rounded-3xl p-5 shadow-sm space-y-2 border-l-4 border-l-[rgb(var(--color-ai-blue))]">
                  <span className="font-mono text-[10px] uppercase text-[rgb(var(--color-ai-blue-deep))] font-semibold">Escenario Esperado (Base)</span>
                  <p className="text-2xl font-bold text-[rgb(var(--color-ai-blue-deep))]">
                    ${projections.yearlySavingsExpected.toLocaleString()} MXN
                  </p>
                  <p className="text-[11px] text-[rgb(var(--color-mute))]">
                    Ahorro anual estimado (35% eficiencia).
                  </p>
                  <p className="text-[10px] font-mono font-semibold pt-1 text-[rgb(var(--color-ai-blue-deep))]">
                    Beneficio 5A: ${projections.fiveYearNetBenefitExpected.toLocaleString()} MXN
                  </p>
                </div>

                {/* Optimistic Scenario */}
                <div className="bg-white border border-[rgb(var(--color-line))] rounded-3xl p-5 shadow-sm space-y-2 border-l-4 border-l-[rgb(var(--color-sage))]">
                  <span className="font-mono text-[10px] uppercase text-[rgb(var(--color-sage))] font-semibold">Escenario Optimista</span>
                  <p className="text-2xl font-bold text-[rgb(var(--color-sage))]">
                    ${projections.yearlySavingsOptimistic.toLocaleString()} MXN
                  </p>
                  <p className="text-[11px] text-[rgb(var(--color-mute))]">
                    Ahorro anual estimado (50% eficiencia).
                  </p>
                  <p className="text-[10px] font-mono font-semibold pt-1 text-[rgb(var(--color-sage))]">
                    Beneficio 5A: ${projections.fiveYearNetBenefitOptimistic.toLocaleString()} MXN
                  </p>
                </div>

                {/* Payback period and hours saved */}
                <div className="md:col-span-3 bg-[rgb(var(--color-cloud))] rounded-2xl p-5 flex flex-col md:flex-row justify-between items-center gap-4 text-sm font-mono border border-[rgb(var(--color-line-soft))]">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-[rgb(var(--color-ai-blue))]" />
                    <span><strong>Horas manuales perdidas al año:</strong> {projections.annualManualHours} Hrs</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-4 w-4 text-[rgb(var(--color-coral))]" />
                    <span><strong>Costo anual de ineficiencia:</strong> ${projections.annualManualCost.toLocaleString()} MXN</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="h-4 w-4 text-[rgb(var(--color-sage))]" />
                    <span><strong>Retorno de inversión:</strong> {projections.paybackMonths} Meses</span>
                  </div>
                </div>

              </div>
            )}

          </div>

        </div>

      </div>
    </main>
  );
}
