import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./index.js";

// Runs the SQL files in backend/drizzle that this database hasn't had yet.
// Same as "npm run db:migrate", but without drizzle-kit, which is only installed for development
try {
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("Database tables are up to date");
} finally {
  // Close the connection, otherwise the script never exits
  await pool.end();
}
