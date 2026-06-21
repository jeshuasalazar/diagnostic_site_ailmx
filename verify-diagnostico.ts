// verify-diagnostico.ts
import { initDb, query } from './src/lib/diagnostico/db';
import { calculateROI } from './src/lib/diagnostico/roiEngine';
import { getLocalBenchmarkFallback } from './src/lib/diagnostico/fallbacks';

async function runTests() {
  console.log('🧪 [Test] Iniciando verificación del Módulo de Diagnóstico...');

  try {
    // 1. Probar base de datos
    console.log('⚙️ [Test] 1. Inicializando base de datos...');
    await initDb();
    console.log('✅ [Test] Base de datos inicializada correctamente.');

    // 2. Probar inserción y lectura en DB
    console.log('⚙️ [Test] 2. Probando operaciones CRUD...');
    const testSessionId = 'test-sess-999';
    
    // Inserción de prueba
    await query(
      `INSERT OR REPLACE INTO diagnosis_sessions (id, session_token, current_phase, company_name, industry)
       VALUES ($1, $2, 'phase1_draft', 'Empresa de Prueba Ltd', 'legal')`,
      [testSessionId, 'test-token-abc']
    );

    // Lectura de prueba
    const selectRes = await query('SELECT * FROM diagnosis_sessions WHERE id = $1', [testSessionId]);
    if (selectRes.rowCount === 0 || selectRes.rows[0].company_name !== 'Empresa de Prueba Ltd') {
      throw new Error('CRUD Test: Fallo al leer o insertar sesión de prueba.');
    }
    console.log('✅ [Test] CRUD completado exitosamente.');

    // 3. Probar Motor de ROI
    console.log('⚙️ [Test] 3. Verificando integridad del Motor ROI...');
    const roiInput = {
      monthlyOperationalHours: 100,
      manualProcessPercentage: 50,
      averageHourlySalary: 200,
      annualSoftwareSpend: 10000,
      solutionCost: 30000
    };
    
    const projections = calculateROI(roiInput);
    
    // Ahorro esperado = (100 * 12 * 0.5 * 200) * 0.35 + 10000 * 0.15 = 120000 * 0.35 + 1500 = 42000 + 1500 = 43500
    if (projections.yearlySavingsExpected !== 43500) {
      throw new Error(`ROI Math: Discrepancia en escenario esperado. Recibido: ${projections.yearlySavingsExpected}, Esperado: 43500`);
    }
    
    // Payback = (30000 / 43500) * 12 = 8.27... -> parseFloat(8.3)
    if (projections.paybackMonths !== 8.3) {
      throw new Error(`ROI Math: Discrepancia en meses de payback. Recibido: ${projections.paybackMonths}, Esperado: 8.3`);
    }

    console.log('✅ [Test] Cálculos matemáticos del Motor ROI son 100% correctos.');

    // 4. Probar benchmarks de fallback
    console.log('⚙️ [Test] 4. Validando base de datos estática de benchmarking...');
    const legalBenchmark = getLocalBenchmarkFallback('legal');
    if (!legalBenchmark || legalBenchmark.market_average_salaries.annual_average !== 540000) {
      throw new Error('Benchmark: Los datos de benchmarking para legal no coinciden.');
    }
    console.log('✅ [Test] Datos de benchmarking y fallbacks validados.');

    // 5. Limpieza de datos de prueba
    console.log('⚙️ [Test] 5. Limpiando datos de prueba...');
    await query('DELETE FROM diagnosis_sessions WHERE id = $1', [testSessionId]);
    console.log('✅ [Test] Limpieza finalizada.');

    console.log('\n🎉 [ÉXITO] Todas las pruebas automatizadas pasaron con 100% de efectividad.');
    process.exit(0);

  } catch (error: any) {
    console.error('\n❌ [FALLO] Error durante las pruebas de integración:', error.message || error);
    process.exit(1);
  }
}

runTests();
