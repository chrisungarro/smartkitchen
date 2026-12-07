import { NextRequest, NextResponse } from "next/server";
import {
  markPaymentVerified,
  verifyPaystackSignature,
} from "@/lib/payments";
import prisma from "@/lib/db";
import { PaymentStatus } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const paystackSig = req.headers.get("x-paystack-signature");
    const flwHash = req.headers.get("verif-hash");
    const stripeSig = req.headers.get("stripe-signature");

    const payload = JSON.parse(rawBody);

    // 1. Paystack Webhook
    if (paystackSig) {
      if (
        process.env.PAYSTACK_SECRET_KEY &&
        !verifyPaystackSignature(rawBody, paystackSig)
      ) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
      if (payload.event === "charge.success" && payload.data?.reference) {
        await markPaymentVerified(
          payload.data.reference,
          String(payload.data.id)
        );
      }
      return NextResponse.json({ received: true });
    }

    // 2. Flutterwave Webhook
    if (flwHash) {
      if (
        process.env.FLUTTERWAVE_SECRET_KEY &&
        flwHash !== process.env.FLUTTERWAVE_SECRET_KEY
      ) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
      if (
        payload.event === "charge.completed" &&
        payload.data?.status === "successful"
      ) {
        await markPaymentVerified(payload.data.tx_ref, String(payload.data.id));
      }
      return NextResponse.json({ received: true });
    }

    // 3. Stripe Webhook
    if (stripeSig) {
      if (payload.type === "checkout.session.completed") {
        const sessionObj = payload.data?.object;
        if (sessionObj?.id) {
          await markPaymentVerified(sessionObj.id, sessionObj.payment_intent);
        }
      } else if (payload.type === "payment_intent.payment_failed") {
        const ref = payload.data?.object?.id;
        if (ref) {
          await prisma.payment.updateMany({
            where: { reference: ref },
            data: { status: PaymentStatus.FAILED },
          });
        }
      }
      return NextResponse.json({ received: true });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 400 });
  }
}
