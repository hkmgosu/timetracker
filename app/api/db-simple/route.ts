import { NextResponse } from "next/server";
import { Client } from "pg";

export async function GET() {
  let client;
  try {
    const connectionString = process.env.DATABASE_URL || "postgresql://gux_qa:RcvQKxuD6uMRqSpN4XyI@timetracker-qa.c4xe8co24vs0.sa-east-1.rds.amazonaws.com:5432/timetracker_qa?sslmode=require";
    
    client = new Client({ connectionString });
    await client.connect();
    
    // Test basic connection
    const result = await client.query('SELECT version()');
    
    // Test if database exists
    const dbExists = await client.query("SELECT datname FROM pg_database WHERE datname = 'timetracker_qa'");
    
    // Test if schema exists (basic tables)
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      LIMIT 5
    `);
    
    return NextResponse.json({
      status: "DB_SIMPLE_OK",
      version: result.rows[0]?.version,
      database_exists: dbExists.rows.length > 0,
      tables: tablesResult.rows.map(r => r.table_name),
      connection_string: connectionString.replace(/:[^:@]*@/, ':***@'), // Hide password
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    return NextResponse.json({
      status: "DB_SIMPLE_ERROR",
      error: error instanceof Error ? error.message : "Unknown error",
      code: (error as any)?.code,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  } finally {
    if (client) {
      try {
        await client.end();
      } catch (e) {
        // Ignore cleanup errors
      }
    }
  }
}