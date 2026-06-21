"use client";

import React, { useState } from 'react';

interface QuestionTreeProps {
  onComplete: (sessionId: string) => void;
}

export function QuestionTree({ onComplete }: QuestionTreeProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('consulting');
  const [description, setDescription] = useState('');
  
  // Question tree answers
  const [q1, setQ1] = useState('Hojas de cálculo y conciliación manual');
  const [q2, setQ2] = useState('Más de 15 horas a la semana');

  // Lead contact info
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');

  const handleNext = () => {
    if (step === 1 && !companyName) {
      setError('Por favor introduce el nombre de la empresa.');
      return;
    }
    if (step === 2 && description.length < 10) {
      setError('Describe la operación con al menos 10 caracteres.');
      return;
    }
    setError(null);
    setStep(prev => prev + 1);
  };

  const handleBack = () => {
    setError(null);
    setStep(prev => prev - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName || !leadEmail || !leadPhone) {
      setError('Por favor completa todos los campos de contacto.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Crear sesión
      const createRes = await fetch('/api/diagnostico/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create' })
      });
      const createData = await createRes.json();
      if (!createData.success) throw new Error(createData.error || 'Error creando sesión');

      const { sessionId } = createData;

      // 2. Guardar respuestas dinámicas
      await fetch('/api/diagnostico/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_answers',
          sessionId,
          stepKey: 'operational_bottlenecks',
          questionText: '¿Cuál es el principal proceso repetitivo de tu staff?',
          selectedOption: q1
        })
      });

      await fetch('/api/diagnostico/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit_answers',
          sessionId,
          stepKey: 'lost_hours',
          questionText: '¿Cuántas horas aproximadas pierde tu equipo a la semana en estas tareas?',
          selectedOption: q2
        })
      });

      // 3. Promocionar Lead
      const promoteRes = await fetch('/api/diagnostico/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'promote_lead',
          sessionId,
          email: leadEmail,
          name: leadName,
          phone: leadPhone,
          companyName,
          industry
        })
      });

      const promoteData = await promoteRes.json();
      if (!promoteData.success) throw new Error(promoteData.error || 'Error al guardar contacto');

      onComplete(sessionId);

    } catch (err: any) {
      setError(err.message || 'Ocurrió un error al procesar el diagnóstico.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto bg-white border border-[rgb(var(--color-line))] rounded-3xl p-8 shadow-sm animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <span className="font-mono text-xs uppercase tracking-widest text-[rgb(var(--color-mute))]">
          Paso {step} de 4
        </span>
        <div className="flex space-x-1">
          {[1, 2, 3, 4].map(s => (
            <div 
              key={s} 
              className={`h-1.5 w-8 rounded-full transition-all duration-300 ${s <= step ? 'bg-[rgb(var(--color-ai-blue))]' : 'bg-[rgb(var(--color-cloud))]'}`} 
            />
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-mono">
          ⚠️ {error}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[rgb(var(--color-ink))]">Identificación de Empresa</h2>
            <p className="text-sm text-[rgb(var(--color-mute))] mt-1">Queremos conocer lo básico para personalizar tu diagnóstico.</p>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">Nombre de la Empresa</label>
              <input 
                type="text" 
                value={companyName}
                onChange={e => setCompanyName(e.target.value)}
                placeholder="Ej. Acme Consulting"
                className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">Sector de la Industria</label>
              <select 
                value={industry}
                onChange={e => setIndustry(e.target.value)}
                className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))] transition-colors"
              >
                <option value="consulting">Consultoría & Asesoría</option>
                <option value="legal">Despachos Legales & Litigación</option>
                <option value="finance">Servicios Financieros & Contables</option>
                <option value="software_it">Software & Tecnología de Información</option>
                <option value="marketing_agency">Agencias de Marketing & Creativas</option>
                <option value="other_professional_services">Otros Servicios Profesionales</option>
              </select>
            </div>
          </div>
          <button 
            onClick={handleNext}
            className="w-full py-3 bg-[rgb(var(--color-ink))] text-white font-medium rounded-xl text-sm transition-transform duration-150 active:scale-98 hover:opacity-95"
          >
            Continuar
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[rgb(var(--color-ink))]">Descripción Operativa</h2>
            <p className="text-sm text-[rgb(var(--color-mute))] mt-1">Explica de forma general a qué se dedica tu personal operativo.</p>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">Descripción de Operaciones</label>
            <textarea 
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Ej. Somos una agencia de marketing digital de 15 personas. Nuestro equipo de cuentas pasa mucho tiempo consolidando reportes mensuales de campañas de Meta y enviando facturas manuales..."
              rows={4}
              className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))] transition-colors resize-none"
            />
          </div>
          <div className="flex space-x-4">
            <button 
              onClick={handleBack}
              className="w-1/3 py-3 border border-[rgb(var(--color-line))] text-[rgb(var(--color-ink))] font-medium rounded-xl text-sm active:scale-98 transition-transform"
            >
              Atrás
            </button>
            <button 
              onClick={handleNext}
              className="w-2/3 py-3 bg-[rgb(var(--color-ink))] text-white font-medium rounded-xl text-sm active:scale-98 transition-transform hover:opacity-95"
            >
              Continuar
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[rgb(var(--color-ink))]">Procesos Clave</h2>
            <p className="text-sm text-[rgb(var(--color-mute))] mt-1">Ayúdanos a perfilar la carga de tareas de tu equipo.</p>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">¿Cuál es el principal proceso repetitivo de tu staff?</label>
              <div className="space-y-2">
                {[
                  'Hojas de cálculo y conciliación manual',
                  'Copiar datos entre herramientas y CRMs',
                  'Generación de reportes y PDFs para clientes',
                  'Envío y redacción de propuestas de venta'
                ].map(opt => (
                  <button 
                    key={opt}
                    onClick={() => setQ1(opt)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all duration-150 ${q1 === opt ? 'border-[rgb(var(--color-ai-blue))] bg-[rgb(var(--color-ai-blue-soft))] text-[rgb(var(--color-ai-blue-deep))] font-medium' : 'border-[rgb(var(--color-line-soft))] bg-[rgb(var(--color-cloud))] text-[rgb(var(--color-ink-2))]'}`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">¿Cuántas horas aproximadas pierde tu equipo a la semana en estas tareas?</label>
              <div className="space-y-2">
                {[
                  'Menos de 5 horas a la semana',
                  'Entre 5 y 15 horas a la semana',
                  'Más de 15 horas a la semana'
                ].map(opt => (
                  <button 
                    key={opt}
                    onClick={() => setQ2(opt)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all duration-150 ${q2 === opt ? 'border-[rgb(var(--color-ai-blue))] bg-[rgb(var(--color-ai-blue-soft))] text-[rgb(var(--color-ai-blue-deep))] font-medium' : 'border-[rgb(var(--color-line-soft))] bg-[rgb(var(--color-cloud))] text-[rgb(var(--color-ink-2))]'}`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex space-x-4">
            <button 
              onClick={handleBack}
              className="w-1/3 py-3 border border-[rgb(var(--color-line))] text-[rgb(var(--color-ink))] font-medium rounded-xl text-sm active:scale-98 transition-transform"
            >
              Atrás
            </button>
            <button 
              onClick={handleNext}
              className="w-2/3 py-3 bg-[rgb(var(--color-ink))] text-white font-medium rounded-xl text-sm active:scale-98 transition-transform hover:opacity-95"
            >
              Continuar
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[rgb(var(--color-ink))]">Información de Contacto</h2>
            <p className="text-sm text-[rgb(var(--color-mute))] mt-1">¿A dónde enviamos los resultados avanzados de la auditoría?</p>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">Tu Nombre Completo</label>
              <input 
                type="text" 
                required
                value={leadName}
                onChange={e => setLeadName(e.target.value)}
                placeholder="Ej. Juan Pérez"
                className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">Correo Electrónico Corporativo</label>
              <input 
                type="email" 
                required
                value={leadEmail}
                onChange={e => setLeadEmail(e.target.value)}
                placeholder="Ej. juan@empresa.com"
                className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[rgb(var(--color-mute))] mb-2">Teléfono de Contacto</label>
              <input 
                type="tel" 
                required
                value={leadPhone}
                onChange={e => setLeadPhone(e.target.value)}
                placeholder="Ej. +52 55 1234 5678"
                className="w-full bg-[rgb(var(--color-cloud))] border border-[rgb(var(--color-line-soft))] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[rgb(var(--color-ai-blue))] transition-colors"
              />
            </div>
          </div>
          <div className="flex space-x-4">
            <button 
              type="button"
              onClick={handleBack}
              className="w-1/3 py-3 border border-[rgb(var(--color-line))] text-[rgb(var(--color-ink))] font-medium rounded-xl text-sm active:scale-98 transition-transform"
            >
              Atrás
            </button>
            <button 
              type="submit"
              disabled={loading}
              className="w-2/3 py-3 bg-[rgb(var(--color-ai-blue))] text-white font-medium rounded-xl text-sm active:scale-98 transition-transform hover:bg-[rgb(var(--color-ai-blue-deep))] disabled:opacity-50"
            >
              {loading ? 'Inicializando Agentes...' : 'Generar Autodiagnóstico'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
