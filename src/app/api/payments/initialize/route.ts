import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth, handleAuthError } from "@/lib/rbac";
import { initializePayment } from "@/lib/payments";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { orderId } = await req.json();

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    const callbackUrl = `${
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
    }/orders/${order.id}`;

    const init = await initializePayment({
      orderId: order.id,
      email: user.email,
      amount: Number(order.total),
      provider: order.paymentMethod,
      callbackUrl,
    });

    await prisma.payment.upsert({
      where: { orderId: order.id },
      update: { reference: init.reference },
      create: {
        orderId: order.id,
        provider: order.paymentMethod,
        reference: init.reference,
        amount: order.total,
      },
    });

    return NextResponse.json({ success: true, data: init });
  } catch (error) {
    return handleAuthError(error);
  }
}
