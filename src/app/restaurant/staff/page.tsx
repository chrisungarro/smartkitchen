"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Users, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface StaffMember {
  id: string;
  role: string;
  isActive: boolean;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export default function RestaurantStaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("KITCHEN");

  const loadStaff = async () => {
    const res = await fetch("/api/restaurant/me");
    const json = await res.json();
    if (json.success) {
      setStaff(json.data.restaurant.staff || []);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/restaurant/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, lastName, email, role }),
    });
    if (res.ok) {
      toast.success("Staff member added");
      setFirstName("");
      setLastName("");
      setEmail("");
      loadStaff();
    } else {
      toast.error("Failed to add staff");
    }
  };

  const handleRemove = async (id: string) => {
    const res = await fetch(`/api/restaurant/staff?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Staff removed");
      loadStaff();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Plus className="h-5 w-5 text-primary" />
            Invite Staff Member
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid sm:grid-cols-5 gap-3">
            <Input
              placeholder="First Name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
            <Input
              placeholder="Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
            <Input
              type="email"
              placeholder="staff@kitchen.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-10 rounded-lg border bg-background px-3 text-sm"
            >
              <option value="MANAGER">Manager</option>
              <option value="KITCHEN">Kitchen Chef</option>
              <option value="CASHIER">Cashier</option>
              <option value="STAFF">General Staff</option>
            </select>
            <Button type="submit">Add Staff</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Team Accounts ({staff.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {staff.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No staff accounts added yet.
            </p>
          ) : (
            staff.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl border p-3.5"
              >
                <div>
                  <p className="font-semibold text-sm">
                    {m.user.firstName} {m.user.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">{m.user.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">{m.role}</Badge>
                  <button
                    onClick={() => handleRemove(m.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
