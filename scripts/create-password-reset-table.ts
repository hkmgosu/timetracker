import { Client } from 'pg';

async function createPasswordResetTable() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || 
      "postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa",
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log('🔗 Conectando a base de datos QA...');
    await client.connect();
    
    console.log('📦 Creando tabla password_reset_tokens...');
    
    // Asegurar que la extensión UUID esté instalada
    await client.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
    
    // Crear la tabla
    await client.query(`
      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        token VARCHAR(255) UNIQUE NOT NULL,
        email VARCHAR(255) NOT NULL,
        expires TIMESTAMP NOT NULL,
        used BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Crear índices
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_email ON password_reset_tokens(email);
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token ON password_reset_tokens(token);
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires ON password_reset_tokens(expires);
    `);
    
    // Verificar que la tabla se creó
    const result = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'password_reset_tokens'
      ORDER BY ordinal_position;
    `);
    
    console.log('✅ Tabla creada exitosamente con las siguientes columnas:');
    result.rows.forEach(row => {
      console.log(`   - ${row.column_name}: ${row.data_type}`);
    });
    
    // Contar registros existentes
    const countResult = await client.query('SELECT COUNT(*) FROM password_reset_tokens');
    console.log(`📊 Registros existentes: ${countResult.rows[0].count}`);
    
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await client.end();
    console.log('🔌 Conexión cerrada');
  }
}

// Ejecutar
createPasswordResetTable()
  .then(() => {
    console.log('🎉 ¡Proceso completado exitosamente!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Error fatal:', error);
    process.exit(1);
  });