import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval("clean up CV imports", { minutes: 17 }, internal.imports.cleanUp, {});

export default crons;
