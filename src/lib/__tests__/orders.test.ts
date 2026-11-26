import { describe, expect, it } from "vitest";
import { checkPaymentMatchesOrder } from "@/lib/orders";

/** Un paiement n'est rapproché d'une commande que s'il lui correspond exactement. */
describe("checkPaymentMatchesOrder", () => {
  const order = { _id: "65a000000000000000000001", total: 4990, paymentId: "pi_1" };
  const pi = {
    id: "pi_1",
    status: "succeeded" as const,
    amount_received: 4990,
    currency: "eur",
    metadata: { orderId: "65a000000000000000000001" },
  };

  it("accepte le paiement exact", () => expect(checkPaymentMatchesOrder(pi, order).ok).toBe(true));
  it("refuse un paiement non abouti", () =>
    expect(checkPaymentMatchesOrder({ ...pi, status: "processing" }, order).ok).toBe(false));
  it("refuse un montant différent", () =>
    expect(checkPaymentMatchesOrder({ ...pi, amount_received: 100 }, order).ok).toBe(false));
  it("refuse le paiement d'une autre commande", () =>
    expect(checkPaymentMatchesOrder({ ...pi, metadata: { orderId: "autre" } }, order).ok).toBe(false));
  it("refuse une autre devise", () => expect(checkPaymentMatchesOrder({ ...pi, currency: "usd" }, order).ok).toBe(false));
});
