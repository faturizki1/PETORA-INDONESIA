export type PaymentAdapterRequest = {
  amount: string;
  orderId: string;
  reference: string;
};

export type PaymentAdapterResult = {
  provider: string;
  externalReference: string | null;
  posted: boolean;
};

export interface PaymentAdapter {
  readonly provider: "cash";
  post(input: PaymentAdapterRequest): Promise<PaymentAdapterResult>;
}

class CashPaymentAdapter implements PaymentAdapter {
  readonly provider = "cash";

  async post(input: PaymentAdapterRequest): Promise<PaymentAdapterResult> {
    return {
      provider: "cash",
      externalReference: input.reference,
      posted: true,
    };
  }
}

export function createPaymentAdapter(
  provider: "cash",
): PaymentAdapter {
  if (provider === "cash") return new CashPaymentAdapter();
  throw new Error("Payment adapter tidak tersedia.");
}
