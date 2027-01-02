/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as account from "../account.js";
import type * as askQuestions from "../askQuestions.js";
import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as cvs from "../cvs.js";
import type * as health from "../health.js";
import type * as http from "../http.js";
import type * as imports from "../imports.js";
import type * as interviews from "../interviews.js";
import type * as jobSearch from "../jobSearch.js";
import type * as letters from "../letters.js";
import type * as lib_ai from "../lib/ai.js";
import type * as lib_budget from "../lib/budget.js";
import type * as lib_codeEmail from "../lib/codeEmail.js";
import type * as lib_cvRow from "../lib/cvRow.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_interviewState from "../lib/interviewState.js";
import type * as lib_jobBoards from "../lib/jobBoards.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_ownedTables from "../lib/ownedTables.js";
import type * as lib_parse from "../lib/parse.js";
import type * as lib_profileRows from "../lib/profileRows.js";
import type * as lib_resend from "../lib/resend.js";
import type * as lib_scripted from "../lib/scripted.js";
import type * as lib_signInCode from "../lib/signInCode.js";
import type * as lib_testMode from "../lib/testMode.js";
import type * as lib_wordingParts from "../lib/wordingParts.js";
import type * as makeCv from "../makeCv.js";
import type * as photo from "../photo.js";
import type * as postingLink from "../postingLink.js";
import type * as profile from "../profile.js";
import type * as questions from "../questions.js";
import type * as readCv from "../readCv.js";
import type * as readTarget from "../readTarget.js";
import type * as runInterview from "../runInterview.js";
import type * as targets from "../targets.js";
import type * as testCodes from "../testCodes.js";
import type * as usage from "../usage.js";
import type * as users from "../users.js";
import type * as writeLetter from "../writeLetter.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  askQuestions: typeof askQuestions;
  auth: typeof auth;
  crons: typeof crons;
  cvs: typeof cvs;
  health: typeof health;
  http: typeof http;
  imports: typeof imports;
  interviews: typeof interviews;
  jobSearch: typeof jobSearch;
  letters: typeof letters;
  "lib/ai": typeof lib_ai;
  "lib/budget": typeof lib_budget;
  "lib/codeEmail": typeof lib_codeEmail;
  "lib/cvRow": typeof lib_cvRow;
  "lib/errors": typeof lib_errors;
  "lib/functions": typeof lib_functions;
  "lib/interviewState": typeof lib_interviewState;
  "lib/jobBoards": typeof lib_jobBoards;
  "lib/limits": typeof lib_limits;
  "lib/ownedTables": typeof lib_ownedTables;
  "lib/parse": typeof lib_parse;
  "lib/profileRows": typeof lib_profileRows;
  "lib/resend": typeof lib_resend;
  "lib/scripted": typeof lib_scripted;
  "lib/signInCode": typeof lib_signInCode;
  "lib/testMode": typeof lib_testMode;
  "lib/wordingParts": typeof lib_wordingParts;
  makeCv: typeof makeCv;
  photo: typeof photo;
  postingLink: typeof postingLink;
  profile: typeof profile;
  questions: typeof questions;
  readCv: typeof readCv;
  readTarget: typeof readTarget;
  runInterview: typeof runInterview;
  targets: typeof targets;
  testCodes: typeof testCodes;
  usage: typeof usage;
  users: typeof users;
  writeLetter: typeof writeLetter;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
