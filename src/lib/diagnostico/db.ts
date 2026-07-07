import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';

const isPostgres = process.env.DATABASE_URL && (
  process.env.DATABASE_URL.startsWith('postgres://') || 
  process.env.DATABASE_URL.startsWith('postgresql://')
);

let pgPool: Pool | null = null;
let sqliteDb: any = null;

if (isPostgres) {
  let databaseHost = 'unknown';
  try {
    databaseHost = new URL(process.env.DATABASE_URL!).hostname;
  } catch (urlError) {
    console.warn('⚠️ [DB] No se pudo parsear el hostname de DATABASE_URL. Usando predeterminado.');
  }

  console.log(`🔌 [DB] Conectando a PostgreSQL (${databaseHost})...`);
  try {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 10000,
      keepAlive: true,
      ssl: {
        rejectUnauthorized: false
      }
    });
    pgPool.on('error', (err) => {
      console.error('❌ [DB] Error en pool PostgreSQL:', err);
    });
  } catch (poolError) {
    console.error('❌ [DB] Error al inicializar Pool de PostgreSQL:', poolError);
  }
} else {
  console.log('📁 [DB] Conectando a SQLite local (diagnostico.db)...');
  try {
    // Dynamic require to avoid loading the native binary during production build
    const sqlite3Module = require('sqlite3').verbose();
    const dbPath = path.join(process.cwd(), 'diagnostico.db');
    sqliteDb = new sqlite3Module.Database(dbPath);
  } catch (sqliteError) {
    console.warn('⚠️ [DB] sqlite3 no disponible (normal en producción). Se requiere DATABASE_URL.');
  }
}

/**
 * Ejecuta una consulta SQL genérica con soporte para traducción Postgres ($1) a SQLite (?)
 */
export function query(sql: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
  return new Promise((resolve, reject) => {
    if (isPostgres) {
      pgPool!.query(sql, params, (err, res) => {
        if (err) return reject(err);
        resolve({ rows: res.rows || [], rowCount: res.rowCount || 0 });
      });
    } else {
      // Reemplazar marcas de parámetro Postgres ($1, $2, ...) por SQLite (?)
      const sqliteSql = sql.replace(/\$(\d+)/g, '?');
      const sqliteParams = params.map(p => p instanceof Date ? p.toISOString() : p);
      
      const normalizedSql = sqliteSql.trim().toUpperCase();
      const isSelect = normalizedSql.startsWith('SELECT') || 
                       normalizedSql.startsWith('PRAGMA') || 
                       normalizedSql.startsWith('WITH') ||
                       normalizedSql.includes('RETURNING');
      
      if (isSelect) {
        sqliteDb!.all(sqliteSql, sqliteParams, (err: Error | null, rows: any[]) => {
          if (err) return reject(err);
          resolve({ rows: rows || [], rowCount: rows ? rows.length : 0 });
        });
      } else {
        sqliteDb!.run(sqliteSql, sqliteParams, function (err: Error | null) {
          if (err) return reject(err);
          resolve({ rows: [], rowCount: this.changes });
        });
      }
    }
  });
}

/**
 * Inicializa la base de datos ejecutando schema.sql
 */
export async function initDb() {
  console.log('🛠️ [DB] Inicializando tablas...');
  try {
    const schemaPath = path.join(process.cwd(), 'src/lib/diagnostico/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    if (isPostgres) {
      await query(schemaSql);
      console.log('✅ [DB] Tablas de PostgreSQL creadas exitosamente.');
    } else {
      // SQLite no soporta múltiples sentencias en run() con parámetros, pero para el esquema plano sin parámetros
      // podemos ejecutar sentencias separadas divididas por punto y coma (;)
      const statements = schemaSql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);
        
      for (const statement of statements) {
        await new Promise<void>((resolve, reject) => {
          sqliteDb!.run(statement, (err: Error | null) => {
            if (err) {
              console.error(`❌ Error ejecutando: ${statement.substring(0, 50)}...`);
              return reject(err);
            }
            resolve();
          });
        });
      }
      console.log('✅ [DB] Tablas de SQLite creadas exitosamente.');
    }
  } catch (error) {
    console.error('❌ [DB] Error al inicializar tablas:', error);
    throw error;
  }
}

// Auto-inicializar en import si estamos corriendo en producción o en backend routes
// Pero evitar hacerlo durante el build de Next.js para prevenir fallos por falta de conexión
if (process.env.NEXT_PHASE !== 'phase-production-build') {
  initDb().catch(err => {
    console.error('❌ [DB] Auto-inicialización falló:', err);
  });
}

