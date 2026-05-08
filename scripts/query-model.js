const path = require('path');
const Module = require('module');
const { execFileSync } = require('child_process');

const sqlitePath = process.argv[2] || path.resolve(__dirname, '..', 'vendor', 'better-sqlite3');
const dbPath = process.argv[3];

// Patch require resolution so `bindings` and `file-uri-to-path` are found in vendor/
const vendorDir = path.resolve(path.dirname(sqlitePath));
const originalResolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'bindings' || request === 'file-uri-to-path') {
    return originalResolveFilename.call(this, path.join(vendorDir, request), parent, isMain, options);
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

const QUERY = "SELECT value FROM ItemTable WHERE key = 'src.vs.platform.reactivestorage.browser.reactiveStorageServiceImpl.persistentStorage.applicationUser'";

function queryWithBetterSqlite3() {
  const Database = require(sqlitePath);
  const db = new Database(dbPath, { readonly: true });
  const row = db.prepare(QUERY).get();
  db.close();
  return row ? row.value : null;
}

function queryWithSqlite3Cli() {
  const result = execFileSync('sqlite3', [dbPath, QUERY], {
    encoding: 'utf8',
    timeout: 10000,
  });
  return result.trim() || null;
}

function extractModelConfig(value) {
  if (!value) return;
  const storage = JSON.parse(value);
  const mc = storage.aiSettings && storage.aiSettings.modelConfig && storage.aiSettings.modelConfig.composer;
  if (mc) process.stdout.write(JSON.stringify(mc));
}

try {
  extractModelConfig(queryWithBetterSqlite3());
} catch (e) {
  try {
    extractModelConfig(queryWithSqlite3Cli());
  } catch (e2) {
    process.stderr.write('both methods failed: ' + e.message + ' | ' + e2.message);
  }
}
