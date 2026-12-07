"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { MessageSquare, Send, Plus } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils";

interface TicketMessage {
  id: string;
  message: string;
  isAdmin: boolean;
  createdAt: string;
  sender: { firstName: string; lastName: string };
}

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  status: string;
  updatedAt: string;
  messages: TicketMessage[];
}

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("ORDER_ISSUE");
  const [firstMessage, setFirstMessage] = useState("");
  const [creating, setCreating] = useState(false);

  const loadTickets = async () => {
    const res = await fetch("/api/support");
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      setTickets(json.data);
      if (!activeId && json.data.length > 0) {
        setActiveId(json.data[0].id);
      }
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const activeTicket = tickets.find((t) => t.id === activeId);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          category,
          message: firstMessage,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success("Support ticket created");
        setSubject("");
        setFirstMessage("");
        await loadTickets();
        setActiveId(json.data.id);
      } else {
        toast.error(json.error || "Failed to create ticket");
      }
    } finally {
      setCreating(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !reply.trim()) return;
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId: activeTicket.id,
        message: reply,
      }),
    });
    if (res.ok) {
      setReply("");
      loadTickets();
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Customer Support
          </h1>
          <p className="text-sm text-muted-foreground">
            Chat with our support team about orders, payments, or deliveries
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* New Ticket & List */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Plus className="h-4 w-4 text-primary" />
                  New Support Request
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateTicket} className="space-y-3">
                  <Input
                    placeholder="Subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-10 rounded-lg border bg-background px-3 text-sm"
                  >
                    <option value="ORDER_ISSUE">Order Issue</option>
                    <option value="PAYMENT">Payment / Refund</option>
                    <option value="DELIVERY">Delivery Delay</option>
                    <option value="ACCOUNT">Account Help</option>
                    <option value="OTHER">Other</option>
                  </select>
                  <Textarea
                    placeholder="Describe how we can help..."
                    value={firstMessage}
                    onChange={(e) => setFirstMessage(e.target.value)}
                    required
                  />
                  <Button type="submit" className="w-full" isLoading={creating}>
                    Start Chat
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-2">
              {tickets.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveId(t.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                    activeId === t.id
                      ? "border-primary bg-primary/5"
                      : "bg-card hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">
                      {t.subject}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {t.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t.ticketNumber} &bull; {formatRelativeTime(t.updatedAt)}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Active Chat Thread */}
          <Card className="lg:col-span-2 flex flex-col min-h-[450px]">
            {activeTicket ? (
              <>
                <CardHeader className="border-b flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">
                      {activeTicket.subject}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {activeTicket.ticketNumber} &bull; {activeTicket.category}
                    </p>
                  </div>
                  <Badge>{activeTicket.status}</Badge>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[380px]">
                  {activeTicket.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex flex-col max-w-[80%] rounded-2xl p-3 text-sm ${
                        m.isAdmin
                          ? "bg-muted self-start"
                          : "bg-primary text-white self-end ml-auto"
                      }`}
                    >
                      <span className="text-[10px] opacity-75 mb-1">
                        {m.isAdmin ? "Support Agent" : "You"}
                      </span>
                      <p>{m.message}</p>
                    </div>
                  ))}
                </CardContent>
                <form
                  onSubmit={handleSendReply}
                  className="p-4 border-t flex gap-2"
                >
                  <Input
                    placeholder="Type your message..."
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                  />
                  <Button type="submit">
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
                <MessageSquare className="h-10 w-10 mb-2" />
                <p className="font-medium">No active conversation selected</p>
                <p className="text-xs mt-1">
                  Create a new support request or select one from the list.
                </p>
              </div>
            )}
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
