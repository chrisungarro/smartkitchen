"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Check, X, Ban, ShieldCheck } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface UserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isSuspended: boolean;
}

interface RestaurantRow {
  id: string;
  name: string;
  city: string;
  verificationStatus: string;
  user: { email: string };
}

interface RiderRow {
  id: string;
  vehicleType: string;
  vehiclePlate?: string | null;
  verificationStatus: string;
  user: { firstName: string; lastName: string; email: string };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantRow[]>([]);
  const [riders, setRiders] = useState<RiderRow[]>([]);

  const loadData = async () => {
    const res = await fetch("/api/admin/users");
    const json = await res.json();
    if (json.success) {
      setUsers(json.data.users);
      setRestaurants(json.data.restaurants);
      setRiders(json.data.riders);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const performAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      toast.success("Action applied");
      loadData();
    } else {
      toast.error("Action failed");
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">User, Restaurant &amp; Rider Management</h2>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">All Users ({users.length})</TabsTrigger>
          <TabsTrigger value="restaurants">
            Restaurants ({restaurants.length})
          </TabsTrigger>
          <TabsTrigger value="riders">Riders ({riders.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">
                      {u.firstName} {u.lastName}
                    </TableCell>
                    <TableCell className="text-xs">{u.email}</TableCell>
                    <TableCell>
                      <select
                        value={u.role}
                        onChange={(e) =>
                          performAction({
                            action: "UPDATE_ROLE",
                            targetId: u.id,
                            role: e.target.value,
                          })
                        }
                        className="h-8 rounded-md border bg-background px-2 text-xs"
                      >
                        <option value="CUSTOMER">CUSTOMER</option>
                        <option value="RESTAURANT">RESTAURANT</option>
                        <option value="RIDER">RIDER</option>
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      </select>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.isSuspended ? "destructive" : "success"}>
                        {u.isSuspended ? "Suspended" : "Active"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {u.isSuspended ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            performAction({
                              action: "UNSUSPEND_USER",
                              targetId: u.id,
                            })
                          }
                        >
                          <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Restore
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            performAction({
                              action: "SUSPEND_USER",
                              targetId: u.id,
                              reason: "Policy violation",
                            })
                          }
                        >
                          <Ban className="h-3.5 w-3.5 mr-1" /> Suspend
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="restaurants">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Restaurant</TableHead>
                  <TableHead>Owner Email</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>KYC Status</TableHead>
                  <TableHead className="text-right">Approval</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {restaurants.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-semibold">{r.name}</TableCell>
                    <TableCell className="text-xs">{r.user.email}</TableCell>
                    <TableCell>{r.city}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          r.verificationStatus === "APPROVED"
                            ? "success"
                            : r.verificationStatus === "REJECTED"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {r.verificationStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() =>
                          performAction({
                            action: "VERIFY_RESTAURANT",
                            targetId: r.id,
                            status: "APPROVED",
                          })
                        }
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() =>
                          performAction({
                            action: "VERIFY_RESTAURANT",
                            targetId: r.id,
                            status: "REJECTED",
                          })
                        }
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="riders">
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rider</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>KYC Status</TableHead>
                  <TableHead className="text-right">Approval</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {riders.map((rider) => (
                  <TableRow key={rider.id}>
                    <TableCell className="font-medium">
                      {rider.user.firstName} {rider.user.lastName}
                      <p className="text-xs text-muted-foreground">
                        {rider.user.email}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs">
                      {rider.vehicleType} {rider.vehiclePlate || ""}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          rider.verificationStatus === "APPROVED"
                            ? "success"
                            : rider.verificationStatus === "REJECTED"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {rider.verificationStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() =>
                          performAction({
                            action: "VERIFY_RIDER",
                            targetId: rider.id,
                            status: "APPROVED",
                          })
                        }
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() =>
                          performAction({
                            action: "VERIFY_RIDER",
                            targetId: rider.id,
                            status: "REJECTED",
                          })
                        }
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
