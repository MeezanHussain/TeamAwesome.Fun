require("dotenv").config({
    path: require("path").resolve(__dirname, "../.env"),
});

const { Pool } = require('pg');

const isProd = process.env.NODE_ENV === 'production';

const dbConfig = {
  dbUser: isProd ? process.env.DB_USER : (process.env.POSTGRES_USER || 'postgres'),
  dbHost: isProd ? process.env.DB_HOST : (process.env.POSTGRES_HOST || 'postgres'),
  dbName: isProd ? process.env.DB_NAME : (process.env.POSTGRES_DB || 'testDB'),
  dbPassword: isProd ? process.env.DB_PASSWORD : (process.env.POSTGRES_PASSWORD || 'password123')
};

const { dbUser, dbHost, dbName, dbPassword } = dbConfig;

// Debug logging
console.log('Database configuration:', {
  user: dbUser,
  host: dbHost,
  database: dbName,
  port: process.env.DB_PORT || 5432,
  isProd
});

const pool = new Pool({
  user: dbUser,
  host: dbHost,
  database: dbName,
  password: dbPassword,
  port: process.env.DB_PORT || 5432,
  ssl: isProd ? {rejectUnauthorized: false } : false,
//   ssl: {rejectUnauthorized: false }
});

// Test connection
pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('PostgreSQL connection error:', err);
});


// Export a query function that returns a promise
module.exports = {
  query: (text, params) => pool.query(text, params),
  pool: pool
};