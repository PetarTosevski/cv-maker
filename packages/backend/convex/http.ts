import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { codeRoute } from "./testCodes";

const http = httpRouter();
auth.addHttpRoutes(http);
// Answers only on a local test backend; everywhere else it is a plain 404.
http.route({ path: "/test/code", method: "GET", handler: codeRoute });

export default http;
