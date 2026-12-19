import { inject } from "vitest";

const databaseUrl = inject("testDatabaseUrl");
if (!databaseUrl) throw new Error("Missing isolated Vitest database");
process.env.DATABASE_URL = databaseUrl;
process.env.OPENAI_API_KEY = "";
process.env.GEMINI_API_KEY = "";
process.env.OPENAI_BASE_URL = "http://127.0.0.1:1";
