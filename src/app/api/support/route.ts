import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { requireAuth, handleAuthError } from "@/lib/rbac";

export async function GET() {
  try {
    const user = await requireAuth();
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: user.id },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            sender: { select: { firstName: true, lastName: true, role: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ success: true, data: tickets });
  } catch (error) {
    return handleAuthError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { ticketId, subject, category, message, orderId } = body;

    if (!message?.trim()) {
      return NextResponse.json(
        { success: false, error: "Message is required" },
        { status: 400 }
      );
    }

    if (ticketId) {
      const ticket = await prisma.supportTicket.findFirst({
        where: { id: ticketId, userId: user.id },
      });
      if (!ticket) {
        return NextResponse.json(
          { success: false, error: "Ticket not found" },
          { status: 404 }
        );
      }

      const msg = await prisma.ticketMessage.create({
        data: {
          ticketId,
          senderId: user.id,
          message: message.trim(),
          isAdmin: false,
        },
      });
      await prisma.supportTicket.update({
        where: { id: ticketId },
        data: { updatedAt: new Date() },
      });

      return NextResponse.json({ success: true, data: msg }, { status: 201 });
    }

    const ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}`;
    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNumber,
        userId: user.id,
        orderId: orderId || null,
        subject: subject || "Customer Support Request",
        category: category || "OTHER",
        messages: {
          create: {
            senderId: user.id,
            message: message.trim(),
            isAdmin: false,
          },
        },
      },
      include: { messages: true },
    });

    return NextResponse.json({ success: true, data: ticket }, { status: 201 });
  } catch (error) {
    return handleAuthError(error);
  }
}
