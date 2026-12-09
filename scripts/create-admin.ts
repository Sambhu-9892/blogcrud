import "dotenv/config";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { prisma } from "../lib/prisma-node";
import { createAdminUser } from "../lib/admin/create-admin-user";

function promptHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY) {
      reject(new Error("No interactive terminal available. Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD instead."));
      return;
    }

    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    let value = "";

    function cleanup() {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
    }

    function onData(chunk: Buffer) {
      const text = chunk.toString("utf8");
      for (const char of text) {
        if (char === "\u0003") {
          cleanup();
          stdout.write("\n");
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\r" || char === "\n") {
          cleanup();
          stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u007f" || char === "\b") {
          if (value.length > 0) {
            value = value.slice(0, -1);
            stdout.write("\b \b");
          }
          continue;
        }
        if (char >= " ") {
          value += char;
          stdout.write("*");
        }
      }
    }

    stdin.on("data", onData);
  });
}

async function main() {
  let name = process.env.ADMIN_NAME?.trim();
  let email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  let password = process.env.ADMIN_PASSWORD;
  const updateExisting = process.env.ADMIN_UPDATE_EXISTING === "true";

  if (!email || !password) {
    const rl = createInterface({ input: stdin, output: stdout });
    try {
      if (!name) name = (await rl.question("Admin name: ")).trim() || "Editor";
      if (!email) email = (await rl.question("Admin email: ")).trim().toLowerCase();
      rl.close();
      password = await promptHidden("Admin password (min 12 characters, input hidden): ");
      const confirmation = await promptHidden("Confirm password: ");
      if (password !== confirmation) throw new Error("Passwords do not match.");
    } catch (error) {
      rl.close();
      throw error;
    }
  }

  if (!name) name = "Editor";
  if (!email || !password) {
    throw new Error("Admin name, email, and password are required.");
  }

  const result = await createAdminUser({
    name,
    email,
    password,
    updateExisting,
  });

  if (result.created) {
    console.log(`✓ Admin account created for ${result.email}.`);
  } else {
    console.log(`✓ Admin account updated for ${result.email}.`);
  }
  console.log("Sign in at /admin/login. Never store the password in source control.");
}

main()
  .catch((error: unknown) => {
    console.error(`✗ ${error instanceof Error ? error.message : "Admin creation failed."}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
