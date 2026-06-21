"use client";

import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { Calendar, CheckCircle2, AlertTriangle, ExternalLink, HelpCircle } from 'lucide-react';

interface Source {
  title: string;
  url: string;
  snippet?: string;
}

interface Bottleneck {
  issue: string;
  impact_description?: string;
  confidence_score: number;
}

interface Projections {
  yearlySavingsConservative: number;
  yearlySavingsExpected: number;
  yearlySavingsOptimistic: number;
  paybackMonths: number;
  fiveYearNetBenefitExpected: number;
}

interface DynamicDashboardProps {
  sessionId: string;
}

export function DynamicDashboard({ sessionId }: DynamicDashboardProps) {
  const [mounted, setMounted] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Inicializando autodiagnóstico...');
  const [questions, setQuestions] = useState<string[]>([]);
  const [researchSources, setResearchSources] = useState<Source[]>([]);
  const [bottlenecks, setBottlenecks] = useState<Bottleneck[]>([]);
  const [projections, setProjections] = useState<Projections | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [calendarBooked, setCalendarBooked] = useState(false);

  useEffect(() => {
    setMounted(true);

    const eventSource = new EventSource(`/api/diagnostico/flow?sessionId=${sessionId}`);

    eventSource.addEventListener('status', (e) => {
      const data = JSON.parse(e.data);
      setStatusMessage(data.message);
    });

    eventSource.addEventListener('questions', (e) => {
      const data = JSON.parse(e.data);
      setQuestions(data.dynamicQuestions || []);
    });

    eventSource.addEventListener('research_data', (e) => {
      const data = JSON.parse(e.data);
      setResearchSources(data.sources || []);
      setBottlenecks(data.industry_bottlenecks || data.bottlenecks || []);
    });

    eventSource.addEventListener('calculations', (e) => {
      const data = JSON.parse(e.data);
      setProjections(data.projections);
      setScore(data.score);
      setLoading(false);
      eventSource.close();
    });

    eventSource.addEventListener('error', (e: any) => {
      console.error('SSE Error:', e);
      setError('Error en la conexión en tiempo real. Recuperando datos alternativos...');
      setStatusMessage('Fallo en la conexión. Cargando datos de respaldo...');
      setLoading(false);
      eventSource.close();
      
      // Intentar cargar fallbacks locales por HTTP
      fetch(`/api/diagnostico/session?id=${sessionId}`)
        .then(res => res.json())
        .then(data => {
          if (data.projections) {
            setProjections(data.projections);
            setScore(data.session.qualification_score || 65);
            if (data.intelligence) {
              setResearchSources(JSON.parse(data.intelligence.sources || '[]'));
              setBottlenecks(JSON.parse(data.intelligence.industry_bottlenecks || '[]'));
            }
          }
        })
        .catch(err => console.error('Error fetching fallback session data:', err));
    });

    return () => {
      eventSource.close();
    };
  }, [sessionId]);

  const handleBookMeeting = async () => {
    try {
      // Simular registro de agenda en DB
      await fetch('/api/diagnostico/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'promote_lead',
          sessionId,
          // Actualización simulada para reservar agenda
        })
      });
      setCalendarBooked(true);
      setTimeout(() => setShowCalendarModal(false), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  const chartData = projections 
    ? Array.from({ length: 5 }, (_, i) => ({
        year: `Año ${i + 1}`,
        ahorro: projections.yearlySavingsExpected * (i + 1)
      }))
    : [];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Indicador de Estado Superior */}
      <div className="bg-white border border-[rgb(var(--color-line))] rounded-2xl p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-3">
          <span className={`h-3 w-3 rounded-full ${loading ? 'bg-[rgb(var(--color-coral))] animate-pulse' : 'bg-[rgb(var(--color-sage))]'}`} />
          <span className="text-xs font-mono tracking-wider text-[rgb(var(--color-mute))] uppercase">
            {statusMessage}
          </span>
        </div>
        {loading && (
          <div className="text-xs text-[rgb(var(--color-ai-blue))] animate-pulse font-mono">
            Analizando datos con IA...
          </div>
        )}
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Bento Box 1: Score de Cualificación */}
        <div className="bg-white border border-[rgb(var(--color-line))] rounded-3xl p-6 flex flex-col justify-between shadow-sm min-h-[240px] transition-all hover:shadow-md">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[rgb(var(--color-mute))]">Cualificación Comercial</span>
            {score !== null ? (
              <div className="mt-4">
                <h3 className="font-display text-5xl font-bold text-[rgb(var(--color-ink))]">{score}/100</h3>
                <p className="text-xs font-mono text-[rgb(var(--color-mute))] mt-1">Score de Aptitud Operativa</p>
              </div>
            ) : (
              <div className="space-y-2 mt-4">
                <div className="h-10 w-24 bg-[rgb(var(--color-cloud))] animate-pulse rounded-xl" />
                <div className="h-3 w-32 bg-[rgb(var(--color-cloud))] animate-pulse rounded-md" />
              </div>
            )}
          </div>
          
          <div className="mt-6">
            <div className="w-full bg-[rgb(var(--color-cloud))] h-2 rounded-full overflow-hidden">
              <div 
                className="bg-[rgb(var(--color-ai-blue))] h-full transition-all duration-1000 ease-out" 
                style={{ width: score ? `${score}%` : '0%' }} 
              />
            </div>
            <p className="text-xs text-[rgb(var(--color-ink-2))] mt-3 font-medium">
              {score && score >= 60 
                ? "🚀 Lead Viable: Recomendado para automatización avanzada." 
                : "💡 Perfil Básico: Se sugiere optimización de flujo estándar."}
            </p>
          </div>
        </div>

        {/* Bento Box 2: Fugas de Eficiencia (Buscadas por Research Agent) */}
        <div className="md:col-span-2 bg-white border border-[rgb(var(--color-line))] rounded-3xl p-6 shadow-sm min-h-[240px] transition-all hover:shadow-md flex flex-col justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[rgb(var(--color-mute))]">Fugas de Eficiencia en el Sector</span>
            
            {bottlenecks.length > 0 ? (
              <div className="mt-4 space-y-3">
                {bottlenecks.slice(0, 3).map((item, index) => (
                  <div key={index} className="flex justify-between items-start border-b border-[rgb(var(--color-line-soft))] pb-2 text-sm">
                    <div>
                      <p className="font-semibold text-[rgb(var(--color-ink))]">{item.issue}</p>
                      <p className="text-xs text-[rgb(var(--color-mute))] mt-0.5">{item.impact_description}</p>
                    </div>
                    <span className="text-[10px] font-mono font-medium text-[rgb(var(--color-sage))] bg-[rgb(var(--color-ai-blue-soft))] px-2 py-0.5 rounded-full ml-4 whitespace-nowrap">
                      Confianza: {(item.confidence_score * 100).toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 mt-4">
                <div className="h-10 bg-[rgb(var(--color-cloud))] animate-pulse rounded-xl w-full" />
                <div className="h-10 bg-[rgb(var(--color-cloud))] animate-pulse rounded-xl w-5/6" />
              </div>
            )}
          </div>
        </div>

        {/* Bento Box 3: Proyección de Ahorro y ROI a 5 Años */}
        <div className="md:col-span-3 bg-[rgb(var(--color-ink))] text-white rounded-3xl p-6 shadow-md transition-all hover:shadow-lg">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest opacity-75">Retorno de Inversión Estimado</span>
              <h4 className="font-display text-2xl font-bold mt-1 text-[rgb(var(--color-white))]">
                Proyección de Ahorros Acumulados a 5 Años
              </h4>
            </div>
            {projections && (
              <div className="flex space-x-6">
                <div>
                  <p className="text-[10px] font-mono uppercase opacity-60">Payback Estimado</p>
                  <p className="text-lg font-bold text-[rgb(var(--color-coral))]">{projections.paybackMonths} Meses</p>
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase opacity-60">Ahorro Anual Esperado</p>
                  <p className="text-lg font-bold text-[rgb(var(--color-ai-blue))]">
                    ${projections.yearlySavingsExpected.toLocaleString()} MXN
                  </p>
                </div>
              </div>
            )}
          </div>

          {mounted && projections ? (
            <div className="h-64 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAhorro" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="rgb(var(--color-ai-blue))" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="rgb(var(--color-ai-blue))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="year" stroke="#6B7484" fontSize={10} fontFamily="monospace" />
                  <YAxis stroke="#6B7484" fontSize={10} fontFamily="monospace" />
                  <Tooltip 
                    contentStyle={{ background: '#1F2D42', border: '1px solid #E8E5DD', borderRadius: '12px', color: '#fff' }} 
                    labelStyle={{ fontFamily: 'monospace', fontSize: '11px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="ahorro" 
                    stroke="rgb(var(--color-ai-blue))" 
                    strokeWidth={2.5}
                    fillOpacity={1} 
                    fill="url(#colorAhorro)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 w-full bg-[#1A2D42] rounded-2xl flex items-center justify-center animate-pulse">
              <span className="text-xs font-mono text-slate-400">Generando curvas matemáticas de rentabilidad...</span>
            </div>
          )}
        </div>

        {/* Bento Box 4: Preguntas del Enrutador e Investigación Web */}
        <div className="md:col-span-2 bg-white border border-[rgb(var(--color-line))] rounded-3xl p-6 shadow-sm transition-all hover:shadow-md">
          <span className="font-mono text-xs uppercase tracking-widest text-[rgb(var(--color-mute))]">Preguntas de Auditoría Formuladas por IA</span>
          {questions.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {questions.map((q, idx) => (
                <li key={idx} className="flex items-start space-x-3 text-sm text-[rgb(var(--color-ink-2))] bg-[rgb(var(--color-cloud))] p-3 rounded-xl">
                  <HelpCircle className="h-5 w-5 text-[rgb(var(--color-ai-blue))] shrink-0 mt-0.5" />
                  <span>{q}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-2 mt-4 animate-pulse">
              <div className="h-8 bg-[rgb(var(--color-cloud))] rounded-xl" />
              <div className="h-8 bg-[rgb(var(--color-cloud))] rounded-xl w-11/12" />
            </div>
          )}
        </div>

        {/* Bento Box 5: Fuentes Web */}
        <div className="bg-white border border-[rgb(var(--color-line))] rounded-3xl p-6 shadow-sm transition-all hover:shadow-md flex flex-col justify-between">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-[rgb(var(--color-mute))]">Fuentes Web Validadas</span>
            {researchSources.length > 0 ? (
              <div className="mt-4 space-y-2">
                {researchSources.map((src, idx) => (
                  <a 
                    key={idx} 
                    href={src.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-2 hover:bg-[rgb(var(--color-cloud))] rounded-lg transition-colors border border-[rgb(var(--color-line-soft))]"
                  >
                    <span className="text-xs font-semibold text-[rgb(var(--color-ink))] truncate mr-2">{src.title}</span>
                    <ExternalLink className="h-3 w-3 text-[rgb(var(--color-ai-blue))] shrink-0" />
                  </a>
                ))}
              </div>
            ) : (
              <div className="space-y-2 mt-4 animate-pulse">
                <div className="h-8 bg-[rgb(var(--color-cloud))] rounded-xl" />
                <div className="h-8 bg-[rgb(var(--color-cloud))] rounded-xl" />
              </div>
            )}
          </div>
          
          <div className="mt-4 border-t border-[rgb(var(--color-line-soft))] pt-3">
            <p className="text-[10px] font-mono text-[rgb(var(--color-mute))]">
              Auditoría respaldada por búsquedas semánticas en tiempo real.
            </p>
          </div>
        </div>

      </div>

      {/* Banner de Agendamiento de Reunión (Fase 2) */}
      {!loading && score && score >= 60 && (
        <div className="bg-[rgb(var(--color-ai-blue-soft))] border border-[rgb(var(--color-ai-blue))] rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-6 animate-slide-up">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="font-display text-xl font-bold text-[rgb(var(--color-ai-blue-deep))]">
              ¡Tu perfil califica para consultoría estratégica gratuita!
            </h3>
            <p className="text-sm text-[rgb(var(--color-ink-2))] max-w-xl">
              Hemos detectado fugas significativas en tus procesos. Agenda una llamada de 20 minutos con uno de nuestros consultores para diseñar tu plan de automatización a la medida.
            </p>
          </div>
          <button 
            onClick={() => setShowCalendarModal(true)}
            className="px-6 py-3 bg-[rgb(var(--color-ink))] text-white font-medium rounded-xl text-sm transition-transform active:scale-98 hover:opacity-95 flex items-center space-x-2 shrink-0"
          >
            <Calendar className="h-4 w-4" />
            <span>Agendar Auditoría</span>
          </button>
        </div>
      )}

      {/* Modal de Calendario de Agenda */}
      {showCalendarModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white border border-[rgb(var(--color-line))] rounded-3xl max-w-md w-full p-6 shadow-xl relative space-y-6">
            <button 
              onClick={() => setShowCalendarModal(false)}
              className="absolute top-4 right-4 text-xs font-mono text-[rgb(var(--color-mute))] hover:text-black"
            >
              Cerrar
            </button>
            <div className="text-center space-y-2">
              <CheckCircle2 className="h-12 w-12 text-[rgb(var(--color-sage))] mx-auto" />
              <h3 className="font-display text-xl font-bold text-[rgb(var(--color-ink))]">Agenda tu Sesión Estratégica</h3>
              <p className="text-xs text-[rgb(var(--color-mute))]">
                Selecciona una fecha simulada para continuar el flujo de consultoría (Fase 2).
              </p>
            </div>
            
            {!calendarBooked ? (
              <div className="space-y-4">
                <div className="bg-[rgb(var(--color-cloud))] p-4 rounded-2xl border border-[rgb(var(--color-line-soft))]">
                  <p className="text-xs font-mono text-[rgb(var(--color-mute))]">Consultor Asignado</p>
                  <p className="text-sm font-bold text-[rgb(var(--color-ink))] mt-0.5">Ing. Diego Morales (aiLearning.co)</p>
                </div>
                
                <button 
                  onClick={handleBookMeeting}
                  className="w-full py-3 bg-[rgb(var(--color-ai-blue))] text-white text-sm font-semibold rounded-xl active:scale-98 transition-transform"
                >
                  Confirmar Agendamiento Simulado
                </button>
              </div>
            ) : (
              <div className="p-4 bg-[rgb(var(--color-ai-blue-soft))] border border-[rgb(var(--color-ai-blue))] rounded-2xl text-center text-xs font-mono text-[rgb(var(--color-ai-blue-deep))]">
                🎉 ¡Llamada agendada con éxito! Redireccionando...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
