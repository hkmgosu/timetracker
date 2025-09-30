import { Client } from 'pg';

async function initDatabase() {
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
    
    // Create UUID extension
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    console.log('✓ UUID extension created');
    
    // Verify extension
    const result = await client.query("SELECT extname FROM pg_extension WHERE extname = 'uuid-ossp'");
    if (result.rows.length > 0) {
      console.log('✓ UUID extension verified');
    }
    
    console.log('\n✅ Database initialized successfully!');
    console.log('You can now run: npx prisma migrate dev');
    
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

// Load environment variables
import * as dotenv from 'dotenv';
dotenv.config();

initDatabase();