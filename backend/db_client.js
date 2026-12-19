import 'dotenv/config'

import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'

let PrismaClient
try {
  ; ({ PrismaClient } = await import('@prisma/client'))
} catch (err) {
  console.error(`
  Error in db_client. Ensure that the database and the client are generated using scripts.
  Error:  ${err.message}
`)
}

const url = process.env.DATABASE_URL ?? 'file:../prisma/dev.db';
const adapter = new PrismaBetterSqlite3({ url: url });
export const prisma = new PrismaClient({ adapter });
