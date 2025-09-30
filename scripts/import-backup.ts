import { Client } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

async function importBackup() {
  const client = new Client({
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    user: process.env.POSTGRES_USER || 'admin',
    password: process.env.POSTGRES_PASSWORD || 'example',
    database: process.env.POSTGRES_DB || 'timetracker'
  });

  try {
    await client.connect();
    console.log('✓ Connected to PostgreSQL');
    
    // Read the backup file
    const backupPath = path.join(__dirname, '../../timetracker-v0/docs/migracion-oficial/postgresql_backup_usuarios.sql');
    const sqlContent = fs.readFileSync(backupPath, 'utf8');
    
    console.log('✓ Read backup file');
    
    // Execute the SQL
    await client.query(sqlContent);
    
    console.log('✓ Backup imported successfully');
    
    // Verify users
    const result = await client.query('SELECT email, username, rol FROM usuarios LIMIT 5');
    console.log('\n✅ Sample users imported:');
    result.rows.forEach(user => {
      console.log(`  - ${user.email} (${user.username}) - Role: ${user.rol}`);
    });
    
  } catch (error) {
    console.error('❌ Error importing backup:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

importBackup();