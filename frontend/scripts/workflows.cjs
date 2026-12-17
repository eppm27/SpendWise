// Run only against a disposable local database. Each run creates a synthetic account.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { env } = require("node:process");
const base = new URL(env.SPENDWISE_TEST_URL || "http://127.0.0.1:5173");
assert.ok(
  ["localhost", "127.0.0.1"].includes(base.hostname) &&
    env.SPENDWISE_TEST_DB === "disposable",
);
(async () => {
  const browser = await chromium.launch({
    channel: env.CHROME_CHANNEL || undefined,
  });
  try {
    const page = await browser.newPage({
      baseURL: base.href,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (dialog) => dialog.accept());
    const fill = (key, value) =>
      page.getByPlaceholder(key, { exact: true }).fill(value);
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const expectText = (text) =>
      page.getByText(text, { exact: false }).first().waitFor();
    const submit = () => page.click("form button[type=submit]");
    const username = "Pocket" + randomUUID().slice(0, 8);
    const password = randomUUID();
    const go = (path) => page.goto(path);
    const login = async (pass) => {
      await fill("Email or Username", username);
      await fill("Password", pass);
      await submit();
      await page.waitForURL("**/dashboard");
    };
    await go("/signup");
    await fill("Username", username);
    await fill("Email", username + "@example.com");
    await fill("Password", password);
    await fill("Confirm Password", password);
    await submit();
    await page.selectOption("#securityQuestion", { index: 1 });
    await fill("Your answer", "peach");
    await submit();
    await page.waitForURL("**/login");
    await login(password);
    await button("Set a monthly limit");
    await button("+ Custom category");
    await fill("Category name", "Books");
    await button("Create category");
    await expectText("+ Custom category");
    await fill("0.00", "100");
    await button("Save goal");
    await expectText("Books Monthly Goal");
    await button("Edit goal");
    await fill("0.00", "95");
    await button("Save goal");
    await expectText("A$95.00");
    await page.click(".ledger-add");
    await fill("0.00", "12.50");
    await fill("Where did you spend?", "Library");
    await page.check("#expense input[type=checkbox]");
    await button("Save");
    await expectText("Expense saved.");
    await page.click("details.ticket summary");
    await button("Edit");
    await page
      .locator("#expense select")
      .nth(1)
      .selectOption({ label: "Books" });
    await page.locator("#expense select").nth(2).selectOption("series");
    await fill("0.00", "18.25");
    await button("Save");
    await expectText("A$18.25");
    await page.reload();
    await expectText("Books ·");
    await expectText("A$18.25");
    await go("/cashflow");
    await expectText("Library");
    await expectText("A$18.25");
    await button("Add income");
    await page.fill("input[name=source]", "Pay");
    await page.fill("input[name=amount]", "600");
    await button("Save income");
    await expectText("A$600.00");
    await go("/expense");
    await button("+ Add expense");
    await fill("0.00", "30");
    await page.locator("#expense select").first().selectOption("USD");
    await button("Save");
    await expectText("$30.00");
    await go("/goals");
    await expectText("A$18.25");
    await go("/dashboard");
    await expectText("$76.75");
    await go("/reports");
    await expectText("A$18.25");
    const download = page.waitForEvent("download");
    await button("Export PDF");
    assert.match((await download).suggestedFilename(), /AUD\.pdf$/);
    await page.selectOption(".currency-choice", "USD");
    await expectText("$30.00");
    await page.setViewportSize({ width: 375, height: 812 });
    await go("/expense");
    await page
      .locator("details.ticket")
      .filter({ hasText: "Library" })
      .locator("summary")
      .click();
    await button("Delete & stop repeating");
    await expectText("schedule cancelled");
    await go("/cashflow");
    await page.selectOption(".currency-choice", "AUD");
    await expectText("No recurring payments in AUD");
    await go("/goals");
    await button("Delete goal");
    await expectText("add your first monthly pocket");
    await go("/account");
    await page.locator("#username").waitFor();
    await page.waitForFunction(
      () => document.querySelector("#username")?.value,
    );
    await page.fill("input[name=displayName]", "Two Words");
    await page.fill("input[type=tel]", "0400111222");
    await button("Save Changes");
    await expectText("Profile updated successfully");
    await page.reload();
    await page.waitForFunction(
      () => document.querySelector("#username")?.value,
    );
    assert.equal(await page.inputValue("#username"), username);
    assert.equal(await page.inputValue("input[name=displayName]"), "Two Words");
    await go("/settings");
    await button("Log Out");
    await page.waitForURL("**/login");
    await expectText("Sign in");
    await go("/dashboard");
    await page.waitForURL("**/login");
    await go("/forgot-password");
    await fill("Email or username", username);
    await submit();
    await fill("Enter your answer", "peach");
    const next = randomUUID();
    await fill("New password", next);
    await fill("Confirm password", next);
    await submit();
    await expectText("Password updated");
    await go("/login");
    await login(next);
    await page.click(".ledger-menu");
    await button("Sign out");
    await page.waitForURL("**/login");
    assert.deepEqual(errors, []);
    console.log("SpendWise browser workflows passed");
  } finally {
    await browser.close();
  }
})();
