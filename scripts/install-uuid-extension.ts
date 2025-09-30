import { Client } from 'pg';

async function installUuidExtension() {
  const client = new Client({
    connectionString: "postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa",
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('Connected to database');
    
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');
    console.log('✅ UUID extension installed successfully');
    
  } catch (error) {
    console.error('❌ Error installing UUID extension:', error);
  } finally {
    await client.end();
  }
}

installUuidExtension();