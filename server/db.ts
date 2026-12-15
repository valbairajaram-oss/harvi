import 'dotenv/config';
import mysql from 'mysql2/promise';

const sslConfig = {
  minVersion: 'TLSv1.2' as const,
  rejectUnauthorized: true,
};

export const TIDB_DATABASE = process.env.TIDB_DATABASE || 'vmsharvi';

export function createRootConnection() {
  return mysql.createConnection({
    host: process.env.TIDB_HOST,
    port: Number(process.env.TIDB_PORT || 4000),
    user: process.env.TIDB_USER,
    password: process.env.TIDB_PASSWORD,
    ssl: sslConfig,
    multipleStatements: false,
  });
}

export const pool = mysql.createPool({
  host: process.env.TIDB_HOST,
  port: Number(process.env.TIDB_PORT || 4000),
  user: process.env.TIDB_USER,
  password: process.env.TIDB_PASSWORD,
  database: TIDB_DATABASE,
  ssl: sslConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 20000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  timezone: '+05:30',
});

pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+05:30'");
});
