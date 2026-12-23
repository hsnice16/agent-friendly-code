// Imported first, as a side effect: lib/db-connection.ts reads RANK_DB_PATH
// when it loads, so a .env read after that import would write to data/rank.db.
try {
  process.loadEnvFile();
} catch {}
