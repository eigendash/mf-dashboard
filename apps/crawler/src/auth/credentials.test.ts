import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";

type AnyMock = (...args: any[]) => any;

// Use vi.hoisted to create mock before hoisting
const { mockResolve, mockCreateClient } = vi.hoisted(() => {
  const mockResolve = vi.fn<AnyMock>();
  const mockCreateClient = vi.fn<AnyMock>().mockResolvedValue({
    secrets: {
      resolve: mockResolve,
    },
  });
  return { mockResolve, mockCreateClient };
});

// Mock 1Password SDK
vi.mock("@1password/sdk", () => ({
  createClient: mockCreateClient,
}));

// Mock process.exit
vi.spyOn(process, "exit").mockImplementation(() => {
  throw new Error("process.exit called");
});

import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getCredentials, getOTP, _resetOpClient } from "./credentials.js";

describe("credentials", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    _resetOpClient();
    process.env = {
      ...originalEnv,
      OP_SERVICE_ACCOUNT_TOKEN: "test-token",
      OP_VAULT: "test-vault",
      OP_ITEM: "test-item",
      OP_TOTP_FIELD: "totp",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe("getCredentials", () => {
    test("returns credentials from 1Password", async () => {
      mockResolve.mockImplementation((path: string) => {
        if (path.includes("username")) return Promise.resolve("test-user@example.com");
        if (path.includes("password")) return Promise.resolve("test-password");
        return Promise.resolve("");
      });

      const result = await getCredentials();

      expect(result).toEqual({
        username: "test-user@example.com",
        password: "test-password",
      });
      expect(mockResolve).toHaveBeenCalledWith("op://test-vault/test-item/username");
      expect(mockResolve).toHaveBeenCalledWith("op://test-vault/test-item/password");
    });

    test("throws error when credentials are empty", async () => {
      mockResolve.mockResolvedValue("");

      await expect(getCredentials()).rejects.toThrow("Failed to get credentials from 1Password");
    });

    test("exits when OP_SERVICE_ACCOUNT_TOKEN is not set", async () => {
      delete process.env.OP_SERVICE_ACCOUNT_TOKEN;
      _resetOpClient();

      await expect(getCredentials()).rejects.toThrow("process.exit called");
    });
  });

  describe("getOTP", () => {
    test("returns OTP from 1Password", async () => {
      mockResolve.mockResolvedValue("123456");

      const result = await getOTP();

      expect(result).toBe("123456");
      expect(mockResolve).toHaveBeenCalledWith("op://test-vault/test-item/totp?attribute=totp");
    });

    test("throws error when OP_TOTP_FIELD is not set", async () => {
      delete process.env.OP_TOTP_FIELD;

      await expect(getOTP()).rejects.toThrow("OP_TOTP_FIELD が設定されていません");
    });

    test("throws error when OTP is empty", async () => {
      mockResolve.mockResolvedValue("");

      await expect(getOTP()).rejects.toThrow("OTP の取得に失敗しました");
    });
  });

  describe("file-based credentials (MF_SECRETS_DIR)", () => {
    let dir: string;

    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), "mf-secrets-"));
      process.env.MF_SECRETS_DIR = dir;
    });

    afterEach(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    test("reads username and password from files without calling 1Password", async () => {
      writeFileSync(join(dir, "mf_username"), "me@example.com\n");
      writeFileSync(join(dir, "mf_password"), "s3cret pass");

      await expect(getCredentials()).resolves.toEqual({
        username: "me@example.com",
        password: "s3cret pass",
      });
      expect(mockCreateClient).not.toHaveBeenCalled();
    });

    test("rejects an empty secret file", async () => {
      writeFileSync(join(dir, "mf_username"), "me@example.com");
      writeFileSync(join(dir, "mf_password"), "\n");

      await expect(getCredentials()).rejects.toThrow("mf_password is empty");
    });

    test("getOTP explains that there is no TOTP source", async () => {
      await expect(getOTP()).rejects.toThrow("no TOTP source");
      expect(mockCreateClient).not.toHaveBeenCalled();
    });
  });
});
