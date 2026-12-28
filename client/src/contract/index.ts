/**
 * The Wallecta API contract, module by module. Maintained by the backend developer.
 * Read `README.md` in this folder before using it.
 */
export * from "./common";
export * from "./define";
export { authEndpoints } from "./auth";
export { usersEndpoints } from "./users";
export { accountEndpoints } from "./account";
export { configEndpoints } from "./config";

import { accountEndpoints } from "./account";
import { authEndpoints } from "./auth";
import { configEndpoints } from "./config";
import { usersEndpoints } from "./users";

export const contract = {
  auth: authEndpoints,
  users: usersEndpoints,
  account: accountEndpoints,
  config: configEndpoints,
} as const;

/** Modules the backend has built and the contract covers. Add a module here when its file is added. */
export const CONTRACT_MODULES = ["auth", "users", "account", "config"] as const;
