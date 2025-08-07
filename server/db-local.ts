// Alternative database configuration for local development
// To use this, rename this file to db.ts and rename the current db.ts to db-replit.ts

import pg from 'pg';
import mysql from 'mysql2/promise';
import { drizzle as drizzlePostgres } from 'drizzle-orm/node-postgres';
import { drizzle as drizzleMySQL } from 'drizzle-orm/mysql2';
import * as schema from "@shared/schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL must be set. Please check your .env file or environment variables."
  );
}

let db: any;

if (databaseUrl.startsWith('postgresql://') || databaseUrl.startsWith('postgres://')) {
  // Local PostgreSQL setup
  const { Client } = pg;
  
  const client = new Client({
    connectionString: databaseUrl,
  });
  
  await client.connect();
  db = drizzlePostgres(client, { schema });
} else if (databaseUrl.startsWith('mysql://')) {
  // Local MySQL setup
  const connection = await mysql.createConnection(databaseUrl);
  db = drizzleMySQL(connection, { schema, mode: 'default' });
} else {
  throw new Error(
    "Unsupported database type. Please use postgresql:// or mysql:// in your DATABASE_URL"
  );
}

export { db };