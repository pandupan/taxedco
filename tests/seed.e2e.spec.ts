import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { promisify } from "node:util";
import { test, expect } from "@playwright/test";

const execute = promisify(execFile);
const projectRequire = createRequire(path.resolve("package.json"));

test("demo seed preserves unchanged sessions and rejects a role collision", async ({
  request,
}) => {
  const login = await request.post("/api/auth/sign-in/email", {
    headers: { Origin: "http://localhost:3000" },
    data: {
      email: process.env.DEMO_USER_EMAIL,
      password: process.env.DEMO_USER_PASSWORD,
    },
  });
  expect(login.status()).toBe(200);
  const sessionBefore = await (
    await request.get("/api/auth/get-session")
  ).json();
  await execute(
    process.execPath,
    [projectRequire.resolve("tsx/cli"), "prisma/seed.ts"],
    { cwd: process.cwd() },
  );
  const sessionAfter = await (
    await request.get("/api/auth/get-session")
  ).json();
  expect(sessionAfter.session.id).toBe(sessionBefore.session.id);
  expect(sessionAfter.user.role).toBe("USER");
  await expect(
    execute(
      process.execPath,
      [projectRequire.resolve("tsx/cli"), "prisma/seed.ts"],
      {
        cwd: process.cwd(),
        env: { ...process.env, DEMO_ADMIN_EMAIL: process.env.DEMO_USER_EMAIL },
      },
    ),
  ).rejects.toMatchObject({ code: 1 });
  const unchanged = await (await request.get("/api/auth/get-session")).json();
  expect(unchanged.user.role).toBe("USER");
});
