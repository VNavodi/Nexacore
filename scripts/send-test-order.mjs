// Sends a signed order to the local server, like a POS would. It makes a real invoice and reduces stock.
// Usage: node scripts/send-test-order.mjs <SKU> <quantity> [orderId]
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"

const [sku, quantity, orderId = `TEST-${Date.now()}`] = process.argv.slice(2)
if (!sku || !Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
  console.error("Usage: node scripts/send-test-order.mjs <SKU> <quantity> [orderId]")
  process.exit(1)
}

const readSecret = () => {
  try {
    const env = readFileSync(new URL("../.env", import.meta.url), "utf8")
    return env.match(/^NEXACORE_WEBHOOK_SECRET=(.*)$/m)?.[1].trim()
  } catch {
    return undefined
  }
}
const secret = process.env.NEXACORE_WEBHOOK_SECRET || readSecret()
if (!secret) {
  console.error("Set NEXACORE_WEBHOOK_SECRET in the .env file first")
  process.exit(1)
}

const url = `${process.env.NEXACORE_API_URL || "http://localhost:8080/api/v1"}/sales/webhook`
const body = JSON.stringify({ orderId, source: "POS", items: [{ sku, quantity: Number(quantity) }], timestamp: Date.now() })
try {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Signature": createHmac("sha256", secret).update(body).digest("base64"),
    },
    body,
  })
  console.log(response.status, await response.text())
} catch {
  console.error(`Cannot reach ${url}. Is the server running?`)
  process.exitCode = 1
}
