import { createHash } from "node:crypto";
import { test as base } from "@playwright/test";

export * from "@playwright/test";

export const test = base.extend({
  extraHTTPHeaders: async ({}, provide, testInfo) => {
    // Model separate clients without weakening the application's real rate limits.
    const client = createHash("sha256")
      .update(`${process.pid}:${testInfo.testId}`)
      .digest();
    await provide({
      "x-forwarded-for": `198.18.${client[0]}.${(client[1] % 254) + 1}`,
    });
  },
  context: async ({ context }, provide) => {
    await context.route(
      /^https:\/\/(?:api|res)\.cloudinary\.com\//,
      async (route) => {
        const headers = await route.request().allHeaders();
        // The synthetic app client address must not change a provider's CORS request.
        delete headers["x-forwarded-for"];
        await route.continue({ headers });
      },
    );
    await provide(context);
  },
});
