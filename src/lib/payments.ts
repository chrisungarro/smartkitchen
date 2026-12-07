import crypto from "crypto";
import prisma from "@/lib/db";
import { PaymentMethod, PaymentStatus } from "@prisma/client";

export interface InitPaymentParams {
  orderId: string;
  email: string;
  amount: number; // in NGN
  provider: PaymentMethod;
  callbackUrl: string;
}

export async function initializePayment(params: InitPaymentParams) {
  const reference = `SK-${params.provider}-${Date.now().toString(36).toUpperCase()}`;

  if (params.provider === "PAYSTACK" && process.env.PAYSTACK_SECRET_KEY) {
    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: params.email,
        amount: Math.round(params.amount * 100), // kobo
        reference,
        callback_url: params.callbackUrl,
        metadata: { orderId: params.orderId },
      }),
    });
    const json = await res.json();
    if (json.status && json.data?.authorization_url) {
      return {
        reference,
        authorizationUrl: json.data.authorization_url as string,
      };
    }
  }

  if (params.provider === "FLUTTERWAVE" && process.env.FLUTTERWAVE_SECRET_KEY) {
    const res = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tx_ref: reference,
        amount: params.amount,
        currency: "NGN",
        redirect_url: params.callbackUrl,
        customer: { email: params.email },
        meta: { orderId: params.orderId },
      }),
    });
    const json = await res.json();
    if (json.status === "success" && json.data?.link) {
      return {
        reference,
        authorizationUrl: json.data.link as string,
      };
    }
  }

  if (params.provider === "STRIPE" && process.env.STRIPE_SECRET_KEY) {
    const body = new URLSearchParams({
      mode: "payment",
      success_url: params.callbackUrl,
      cancel_url: params.callbackUrl,
      "line_items[0][price_data][currency]": "ngn",
      "line_items[0][price_data][unit_amount]": String(Math.round(params.amount * 100)),
      "line_items[0][price_data][product_data][name]": `Smart Kitchen Order`,
      "line_items[0][quantity]": "1",
      "metadata[orderId]": params.orderId,
    });

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });
    const json = await res.json();
    if (json.url) {
      return {
        reference: json.id || reference,
        authorizationUrl: json.url as string,
      };
    }
  }

  // Sandbox / Demo fallback URL
  return {
    reference,
    authorizationUrl: `${params.callbackUrl}?reference=${reference}&simulated=true`,
  };
}

export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature) return false;
  const hash = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");
  return hash === signature;
}

export async function markPaymentVerified(
  reference: string,
  providerTxId?: string
) {
  const payment = await prisma.payment.findUnique({ where: { reference } });
  if (!payment) return null;

  const [updatedPayment] = await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.SUCCESS,
        providerTxId,
        paidAt: new Date(),
      },
    }),
    prisma.order.update({
      where: { id: payment.orderId },
      data: { paymentStatus: PaymentStatus.SUCCESS },
    }),
  ]);

  return updatedPayment;
}
