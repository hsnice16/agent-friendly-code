import "./load-env";

import { db } from "../lib/db";
import { ensureIndexes, ensureRepoAbout, ensureSignalByModel } from "../lib/db-schema";

ensureRepoAbout(db);
ensureSignalByModel(db);
ensureIndexes(db);
console.log("DB initialized at", db.name);
