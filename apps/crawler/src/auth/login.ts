import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { mfUrls } from "@mf-dashboard/meta/urls";
import type { BrowserContext, Page } from "playwright";
import { log, debug } from "../logger.js";
import { navigateToAccountsPage } from "../scrapers/refresh.js";
import { getCredentials, getOTP } from "./credentials.js";
import { hasAuthState, saveAuthState } from "./state.js";

const TIMEOUTS = {
  redirect: 2000,
  short: 5000,
  medium: 10000,
  long: 15000,
  login: 30000,
};

const MONEY_FORWARD_ME_ORIGIN = new URL(mfUrls.home).origin;
const AUTHENTICATED_PATHNAME = new URL(mfUrls.accounts).pathname;

const SELECTORS = {
  mfidEmail: 'input[name="mfid_user[email]"]',
  mfidPassword: 'input[name="mfid_user[password]"]',
  mfidSubmit: "#submitto",
  mfidOtpInput: 'input[autocomplete="one-time-code"], input[name*="otp"], input[name*="code"]',
  mfidEmailOtpInput:
    'input[inputmode="numeric"], input[type="tel"], input[autocomplete="one-time-code"], input[name*="otp"], input[name*="code"], input[type="text"]',
  mfidOtpSubmit: '#submitto, button:text-is("認証する"), button:text-is("Verify")',
  mePassword: 'input[type="password"]',
  meSignIn: 'button:has-text("Sign in")',
};

let traceStep = 0;

/**
 * Opt-in diagnostics (LOGIN_TRACE=true): screenshot + URL after each login step into ./debug.
 * Password inputs are masked by the browser; screenshots still show the email and page content,
 * so keep the debug directory private and delete it afterwards.
 */
async function trace(page: Page, name: string): Promise<void> {
  if (process.env.LOGIN_TRACE !== "true") return;
  try {
    const dir = path.resolve("debug");
    await mkdir(dir, { recursive: true });
    traceStep += 1;
    const file = path.join(dir, `login-${String(traceStep).padStart(2, "0")}-${name}.png`);
    await page.screenshot({ path: file, fullPage: true });
    debug(`[trace] ${name}: ${page.url().split("?")[0]}`);
  } catch (err) {
    debug(`[trace] ${name} failed:`, err);
  }
}

/**
 * Money Forward ID "additional verification": on a new/unfamiliar device it emails a 6-digit code
 * (page /email_otp). It cannot be automated safely, so it is a one-time interactive approval:
 * run the crawler in a terminal, type the emailed code, and the approved session is saved
 * (auth state) and reused by later non-interactive runs.
 */
export async function handleEmailOtp(page: Page): Promise<void> {
  if (!process.stdin.isTTY) {
    throw new Error(
      "Money Forward sent an email verification code (new-device check). " +
        "Run scripts/lan-mf-login.sh once in a terminal to approve this browser; the session is then reused.",
    );
  }

  await trace(page, "email-otp-page");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let code: string;
  try {
    code = (await rl.question("Enter the 6-digit code Money Forward emailed you: ")).trim();
  } finally {
    rl.close();
  }
  if (!/^\d{6}$/.test(code)) throw new Error("Expected a 6-digit verification code");

  const input = page.locator(SELECTORS.mfidEmailOtpInput).first();
  await input.waitFor({ state: "visible", timeout: TIMEOUTS.medium });
  await input.fill(code);
  await page.locator(SELECTORS.mfidOtpSubmit).first().click();

  try {
    await page.waitForURL((url) => !url.pathname.includes("/email_otp"), {
      timeout: TIMEOUTS.login,
    });
  } catch {
    throw new Error("Login failed: Money Forward did not accept the verification code");
  }
  await trace(page, "after-email-otp");
}

function isLoggedInUrl(url: string): boolean {
  try {
    const currentUrl = new URL(url);
    return (
      currentUrl.origin === MONEY_FORWARD_ME_ORIGIN &&
      (currentUrl.pathname === AUTHENTICATED_PATHNAME ||
        currentUrl.pathname.startsWith(`${AUTHENTICATED_PATHNAME}/`))
    );
  } catch {
    return false;
  }
}

function buildAccountSelector(username: string): string {
  return `button:has-text("${username}"), button:has-text("メールアドレスでログイン"), button:has-text("Sign in with email")`;
}

async function waitForUrlChange(page: Page, timeout: number = TIMEOUTS.redirect): Promise<void> {
  const initialUrl = page.url();
  try {
    await page.waitForURL((url) => url.toString() !== initialUrl, { timeout });
  } catch {
    // Ignore timeout: no redirect happened
  }
}

async function maybeHandleOtp(
  page: Page,
  {
    inputSelector,
    submitSelector,
    label,
    timeout = TIMEOUTS.short,
  }: {
    inputSelector: string;
    submitSelector: string;
    label: string;
    timeout?: number;
  },
): Promise<void> {
  try {
    debug(`Checking for ${label} OTP...`);
    const otpInput = page.locator(inputSelector).first();
    await otpInput.waitFor({ state: "visible", timeout });

    debug(`${label} OTP required, getting from 1Password...`);
    const otp = await getOTP();
    await otpInput.fill(otp);
    debug("Clicking verify button...");
    await page.locator(submitSelector).first().click();
  } catch {
    debug(`${label} OTP not required`);
  }
}

/**
 * Check if the current session is valid by navigating to Money Forward
 * and checking if we're redirected to login page
 */
async function isSessionValid(page: Page): Promise<boolean> {
  debug("Checking if session is valid...");

  try {
    // Navigate to a page that requires an authenticated Money Forward ME session.
    // The public home page cannot prove that the session is valid.
    await navigateToAccountsPage(page);

    // Wait a bit for potential redirects
    await waitForUrlChange(page);

    const currentUrl = page.url();
    debug("Current URL after navigation:", currentUrl);

    // If we're on the main site (not login/id page), session is valid
    if (isLoggedInUrl(currentUrl)) {
      log("Session is valid!");
      return true;
    }

    debug("Session is invalid, need to login");
    return false;
  } catch (err) {
    debug("Error checking session:", err);
    return false;
  }
}

/**
 * Login with auth state if available, otherwise perform full login
 */
export async function loginWithAuthState(page: Page, context: BrowserContext): Promise<void> {
  // If auth state exists, check if session is valid
  if (hasAuthState()) {
    debug("Auth state found, checking session validity...");

    const valid = await isSessionValid(page);
    if (valid) {
      debug("Using existing session from auth state");
      // Persist cookies Money Forward refreshed during the validity check, so the session keeps sliding forward.
      await saveAuthState(context);
      return;
    }

    debug("Session expired, performing full login...");
  } else {
    debug("No auth state found, performing full login...");
  }

  // Perform full login
  await login(page);

  // Save auth state after successful login
  await saveAuthState(context);
}

export async function login(page: Page): Promise<void> {
  const { username, password } = await getCredentials();

  debug("Navigating to login page...");
  await page.goto(mfUrls.auth.signIn, {
    waitUntil: "domcontentloaded",
  });
  await trace(page, "01-login-page");

  // Enter email
  debug("Entering email...");
  const emailInput = page.locator(SELECTORS.mfidEmail);
  await emailInput.waitFor({ state: "visible", timeout: TIMEOUTS.medium });
  await emailInput.fill(username);
  await trace(page, "email-filled");

  // Click sign in button
  debug("Clicking Sign in button...");
  await page.locator(SELECTORS.mfidSubmit).click();
  await page.waitForTimeout(1500);
  await trace(page, "after-email-submit");

  // Wait for password field
  debug("Waiting for password page...");
  const passwordInput = page.locator(SELECTORS.mfidPassword);
  await passwordInput.waitFor({ state: "visible", timeout: TIMEOUTS.medium });

  // Enter password
  debug("Entering password...");
  await passwordInput.fill(password);
  await trace(page, "password-filled");
  debug("Clicking Sign in button...");
  await page.locator(SELECTORS.mfidSubmit).click();
  await page.waitForTimeout(2500);
  await trace(page, "after-password-submit");

  // Wait until the password submission has actually navigated away from the password page.
  // Without this, the broad moneyforward.com URL wait below matches immediately (we are still on
  // id.moneyforward.com/sign_in/password) and the next goto() cancels the in-flight login.
  try {
    await page.waitForURL((url) => !url.toString().startsWith(mfUrls.auth.password), {
      timeout: TIMEOUTS.login,
    });
  } catch {
    throw new Error(
      "Login failed: Money Forward did not accept the password (still on the password page)",
    );
  }

  if (new URL(page.url()).pathname.includes("/email_otp")) {
    await handleEmailOtp(page);
  }

  // Check if OTP is required
  await maybeHandleOtp(page, {
    inputSelector: SELECTORS.mfidOtpInput,
    submitSelector: SELECTORS.mfidOtpSubmit,
    label: "MFID",
  });

  await trace(page, "after-otp-check");

  // Wait for redirect after login
  debug("Waiting for login to complete...");
  await page.waitForURL(/https:\/\/(id\.)?moneyforward\.com\/.*/, {
    timeout: TIMEOUTS.login,
  });

  // Navigate to Money Forward ME - will redirect to MFID for auth
  debug("Navigating to Money Forward ME...");
  // Don't wait for full load, just start navigation
  await page.goto(mfUrls.signIn);

  // Wait a bit for redirect to start
  await waitForUrlChange(page);
  await trace(page, "after-me-signin-goto");

  // If we're still on the ME domain, we might be logged in or need more time
  let currentUrl = page.url();
  debug("URL after initial wait:", currentUrl);
  if (currentUrl.startsWith(mfUrls.signIn)) {
    // Wait for redirect to MFID
    debug("Waiting for MFID redirect...");
    await page.waitForURL(/id\.moneyforward\.com/, {
      timeout: TIMEOUTS.long,
    });
    currentUrl = page.url();
  }

  debug("Current URL:", currentUrl);

  // Check if already on ME home (session is valid)
  if (isLoggedInUrl(currentUrl)) {
    debug("Already logged in to ME!");
    return;
  }

  // Check if we're on account selector or password page
  if (currentUrl.includes("account_selector")) {
    // Click account button (contains email address)
    debug("Account selector found, clicking account...");
    // Try multiple selectors: email address, or Japanese/English text
    const accountButton = page.locator(buildAccountSelector(username)).first();
    await accountButton.waitFor({ state: "visible", timeout: TIMEOUTS.short });

    // Click and wait for navigation (either to password page or directly to ME)
    debug("Clicking account and waiting for navigation...");
    await accountButton.click();

    // Wait for either password page or direct redirect to ME
    await page.waitForURL(/id\.moneyforward\.com\/sign_in\/password|moneyforward\.com\//, {
      timeout: TIMEOUTS.long,
    });
    currentUrl = page.url();
  }

  // Check if we need to enter password or already redirected to ME
  if (currentUrl.includes(mfUrls.auth.password)) {
    // Wait for password page
    debug("Waiting for ME password page...");
    const mePasswordInput = page.locator(SELECTORS.mePassword).first();
    await mePasswordInput.waitFor({ state: "visible", timeout: TIMEOUTS.medium });

    // Enter password
    debug("Entering ME password...");
    await mePasswordInput.fill(password);

    // Click Sign in button
    debug("Clicking Sign in button...");
    await page.locator(SELECTORS.meSignIn).click();

    // Wait for redirect to ME
    debug("Waiting for ME redirect...");
    await page.waitForURL(`${mfUrls.home}**`, { timeout: TIMEOUTS.login });
  } else {
    debug("Already redirected to ME (session exists)");
  }

  // Recheck against an authenticated-only page. moneyforward.com/ itself is
  // publicly accessible and therefore cannot be used as proof of login.
  await navigateToAccountsPage(page);
  await waitForUrlChange(page);
  await trace(page, "after-accounts-page");

  if (!isLoggedInUrl(page.url())) {
    throw new Error("Login failed: browser did not reach Money Forward ME");
  }

  log("Login successful!");
}
