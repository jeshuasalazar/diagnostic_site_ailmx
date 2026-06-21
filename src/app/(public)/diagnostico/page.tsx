"use client";

import React, { useState } from 'react';
import { QuestionTree } from '@/components/diagnostico/QuestionTree';
import { DynamicDashboard } from '@/components/diagnostico/DynamicDashboard';

export default function DiagnosticoPage() {
  const [sessionId, setSessionId] = useState<string | null>(null);

  return (
    <main className="min-h-screen bg-[rgb(var(--color-paper))] text-[rgb(var(--color-ink))] font-sans p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex justify-between items-center pb-6 border-b border-[rgb(var(--color-line))]">
          <div className="flex items-center space-x-3">
            <span className="font-display font-bold text-lg tracking-tight text-[rgb(var(--color-ink))]">
              aiLearning<span className="text-[rgb(var(--color-ai-blue))]">.co</span>
            </span>
            <span className="text-[10px] font-mono tracking-widest text-[rgb(var(--color-mute))] uppercase border border-[rgb(var(--color-line))] px-2 py-0.5 rounded-full">
              Auditoría AI
            </span>
          </div>
          <div>
            <a 
              href="mailto:soporte@ailearning.co" 
              className="text-xs font-mono text-[rgb(var(--color-mute))] hover:text-black transition-colors"
            >
              soporte@ailearning.co
            </a>
          </div>
        </header>

        {/* Content */}
        {!sessionId ? (
          <div className="space-y-8 pt-6">
            <div className="text-center space-y-4 max-w-2xl mx-auto">
              <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[rgb(var(--color-ink))] leading-none">
                Audita y Calcula el ROI de la <span className="text-[rgb(var(--color-ai-blue))]">Automatización AI</span>
              </h1>
              <p className="text-sm md:text-base text-[rgb(var(--color-mute))]">
                Descubre cuántas horas y dinero pierde tu equipo en tareas repetitivas. Nuestro sistema de agentes analizará tu sector en tiempo real.
              </p>
            </div>
            
            <QuestionTree onComplete={(id) => setSessionId(id)} />
          </div>
        ) : (
          <div className="space-y-6 pt-6">
            <div className="space-y-1">
              <h1 className="font-display text-3xl font-bold tracking-tight text-[rgb(var(--color-ink))]">
                Dashboard de Diagnóstico Operativo
              </h1>
              <p className="text-xs font-mono text-[rgb(var(--color-mute))]">
                ID de Auditoría: {sessionId}
              </p>
            </div>

            <DynamicDashboard sessionId={sessionId} />
          </div>
        )}

      </div>
    </main>
  );
}
