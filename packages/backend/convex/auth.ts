import { convexAuth } from "@convex-dev/auth/server";
import { codeProvider } from "./lib/signInCode";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [codeProvider],
});
