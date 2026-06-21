import { expect, Page, test } from "@playwright/test"

const row = (page: Page, text: string) => page.locator("tbody tr", { hasText: text }).first()

async function expectStock(page: Page, stock: number) {
  await page.goto("/items")
  await expect(row(page, "Blue Pen")).toContainText(`${stock} in stock`)
}

/** Needs an empty database: see the README. */
test("buy, receive, sell and cancel, with the right stock after every step", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept())

  await test.step("register the first admin", async () => {
    await page.goto("/register")
    // The page switches to the login form when there already is a user.
    await page.waitForLoadState("networkidle")
    await expect(page.locator("#fullname"), "The database is not empty").toBeVisible()
    await page.fill("#fullname", "Test Admin")
    await page.fill("#company", "Test Shop")
    await page.fill("#phone", "0771234567")
    await page.fill("#email", "admin@example.com")
    await page.fill("#password", "secret1")
    await page.fill("#confirmPassword", "secret1")
    await page.locator("#terms").click()
    await page.getByRole("button", { name: "Register Account" }).click()
    await page.waitForURL("**/dashboard")
  })

  await test.step("add an item with 10 in stock", async () => {
    await page.goto("/items")
    await page.getByRole("button", { name: "New Item" }).click()
    await expect(page.locator("#sku")).not.toHaveValue("")
    await page.fill("#name", "Blue Pen")
    await page.getByRole("dialog").getByRole("combobox").click()
    await page.getByRole("option").first().click()
    await page.fill("#costPrice", "6")
    await page.fill("#sellingPrice", "10")
    await page.fill("#openingStock", "10")
    await page.getByRole("dialog").getByRole("button", { name: /Save|Create|Add/ }).click()
    await expect(row(page, "Blue Pen")).toContainText("10 in stock")
  })
  const sku = (await row(page, "Blue Pen").locator("td").first().innerText()).trim()

  await test.step("add a vendor", async () => {
    await page.goto("/vendors")
    await page.getByRole("button", { name: "New Vendor" }).click()
    await page.fill("#companyName", "Pen Supplier")
    await page.getByPlaceholder("Product name").fill("Blue Pen")
    await page.getByRole("dialog").getByRole("combobox").click()
    await page.getByRole("option").first().click()
    await page.getByRole("dialog").getByRole("button", { name: /Save|Create/ }).click()
    await expect(row(page, "Pen Supplier")).toBeVisible()
  })

  await test.step("order 5 and receive them: 15 in stock", async () => {
    await page.goto("/purchase-orders")
    await page.getByRole("button", { name: "New Purchase Order" }).click()
    const dialog = page.getByRole("dialog")
    await dialog.getByRole("combobox", { name: "Vendor" }).click()
    await page.getByRole("option", { name: "Pen Supplier" }).click()
    await dialog.getByRole("combobox", { name: "Item" }).click()
    await page.getByRole("option", { name: /Blue Pen/ }).click()
    await dialog.locator("input[type=number]").first().fill("5")
    await dialog.getByRole("button", { name: /Place|Create|Save/ }).last().click()

    await row(page, "Pen Supplier").getByRole("button", { name: "Receive" }).click()
    await page.getByLabel("Quantity received: Blue Pen").fill("5")
    await page.getByRole("button", { name: "Add to Stock" }).click()
    await expect(page.getByText("Stock has been updated.")).toBeVisible()
    await expectStock(page, 15)
  })

  await test.step("sell 3: 12 in stock", async () => {
    await startSale(page, sku, 3)
    await expect(page.getByText("Sale confirmed!")).toBeVisible()
    await expectStock(page, 12)
  })

  await test.step("the dashboard shows the sale", async () => {
    await page.goto("/dashboard")
    await expect(page.getByRole("link", { name: /Sales today/ })).toContainText("30.00")
    await expect(page.getByRole("link", { name: /Stock on hand/ })).toContainText("12 units")
  })

  await test.step("selling 100 is refused", async () => {
    await startSale(page, sku, 100)
    await expect(page.getByText(/Not enough stock/).first()).toBeVisible()
    await expect(page.getByText("Sale confirmed!")).toBeHidden()
    await expectStock(page, 12)
  })

  await test.step("cancel the sale: 15 in stock", async () => {
    await page.goto("/sales-orders")
    await row(page, "Walk-in").getByRole("button", { name: "Cancel" }).click()
    await expect(row(page, "Walk-in")).toContainText("Cancelled")
    await expectStock(page, 15)
    await page.goto("/dashboard")
    await expect(page.getByRole("link", { name: /Sales today/ })).toContainText("0 invoices")
  })
})

async function startSale(page: Page, sku: string, quantity: number) {
  await page.goto("/sales-orders")
  await page.getByRole("combobox", { name: "Customer" }).click()
  await page.getByPlaceholder("Name or phone").fill("Walk-in")
  await page.getByText("for this invoice only").click()
  await page.getByRole("button", { name: "Add Item" }).click()
  await page.getByPlaceholder("SKU", { exact: true }).fill(sku)
  await page.getByPlaceholder("SKU", { exact: true }).blur()
  await expect(page.getByPlaceholder("Filled in from SKU")).toHaveValue("Blue Pen")
  await page.getByPlaceholder("Qty", { exact: true }).fill(String(quantity))
  await page.getByRole("button", { name: "Confirm Sale" }).click()
}
