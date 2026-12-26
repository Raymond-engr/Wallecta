import { z } from "zod";
import { moneyString } from "./common";
import { defineEndpoint } from "./define";

export const publicConfig = z.object({
  features: z.object({
    dedicatedVirtualAccounts: z.boolean(),
    autoBankPayouts: z.boolean(),
    virtualCards: z.boolean(),
    cryptoRamp: z.boolean(),
  }),
  limits: z.object({
    /** Tier 0 daily limit. The meaning (per day or lifetime) is still being decided (decision D-11). */
    tier0DailyNgn: moneyString,
    minAirtimeNgn: moneyString,
  }),
});
export type PublicConfig = z.infer<typeof publicConfig>;

export const getConfig = defineEndpoint({
  id: "config.get",
  method: "GET",
  path: "/config",
  auth: "none",
  summary: "Which products are switched on, so a signed-out visitor never sees a product that is not available.",
  successStatus: 200,
  data: publicConfig,
  errors: [],
  notes: [
    "Public and cacheable for 60 seconds (weak ETag, so `If-None-Match` can return 304).",
    "Use it on the landing page and before login. `cryptoRamp` is also false on `app.wallecta.com` by design: the companion site hides crypto regardless.",
    "No user data in it. A flag that is not in this response is not public.",
  ],
  example: {
    data: {
      features: { dedicatedVirtualAccounts: false, autoBankPayouts: false, virtualCards: false, cryptoRamp: false },
      limits: { tier0DailyNgn: "50000.00", minAirtimeNgn: "50.00" },
    },
    message: "Config",
  },
});

export const configEndpoints = { getConfig } as const;
