import { Client } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

async function createSchema() {
  const client = new Client({
    connectionString: "postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa",
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('Connected to database');
    
    // Read the schema file
    const schemaPath = path.join(__dirname, 'schema-and-test-data.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    // Execute the schema
    await client.query(schemaSql);
    console.log('✅ Schema created successfully');
    
  } catch (error) {
    console.error('❌ Error creating schema:', error);
  } finally {
    await client.end();
  }
}

createSchema();