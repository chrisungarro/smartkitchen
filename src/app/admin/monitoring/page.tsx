"use client";

import { useState, useEffect } from "react";
import { Activity, ShieldAlert, MapPin, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/utils";

interface SystemData {
  health: {
    status: string;
    database: string;
    uptimeSeconds: number;
    timestamp: string;
  };
  auditLogs: {
    id: string;
    action: string;
    entity: string;
    createdAt: string;
    user?: { email: string } | null;
  }[];
  errorLogs: {
    id: string;
    level: string;
    source: string;
    message: string;
    resolved: boolean;
    createdAt: string;
  }[];
  onlineRiders: {
    id: string;
    currentLatitude?: number | null;
    currentLongitude?: number | null;
    serviceArea?: string | null;
    user: { firstName: string; lastName: string; phone?: string | null };
  }[];
}

export default function AdminMonitoringPage() {
  const [data, setData] = useState<SystemData | null>(null);

  useEffect(() => {
    fetch("/api/admin/system")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setData(json.data);
      });
  }, []);

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">System Health</p>
              <p className="text-xl font-bold text-success mt-1">
                {data.health.status}
              </p>
            </div>
            <CheckCircle2 className="h-8 w-8 text-success" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Database</p>
              <p className="text-xl font-bold mt-1">{data.health.database}</p>
            </div>
            <Activity className="h-8 w-8 text-primary" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Online Riders</p>
              <p className="text-xl font-bold mt-1">
                {data.onlineRiders.length} Active
              </p>
            </div>
            <MapPin className="h-8 w-8 text-amber-500" />
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="audit">
        <TabsList>
          <TabsTrigger value="audit">
            Audit Logs ({data.auditLogs.length})
          </TabsTrigger>
          <TabsTrigger value="riders">
            Live Rider GPS ({data.onlineRiders.length})
          </TabsTrigger>
          <TabsTrigger value="errors">
            Error Logs ({data.errorLogs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="audit">
          <Card>
            <CardContent className="p-4 space-y-2">
              {data.auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between text-xs border-b pb-2 last:border-0"
                >
                  <div>
                    <Badge variant="outline" className="mr-2">
                      {log.action}
                    </Badge>
                    <span className="font-medium">{log.entity}</span>
                    {log.user && (
                      <span className="text-muted-foreground ml-2">
                        by {log.user.email}
                      </span>
                    )}
                  </div>
                  <span className="text-muted-foreground">
                    {formatDate(log.createdAt)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="riders">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Active Dispatch Fleet</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.onlineRiders.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">
                      {r.user.firstName} {r.user.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {r.serviceArea || "General Zone"}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {r.currentLatitude?.toFixed(4) || "N/A"},{" "}
                    {r.currentLongitude?.toFixed(4) || "N/A"}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="errors">
          <Card>
            <CardContent className="p-4 space-y-2">
              {data.errorLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No errors logged.
                </p>
              ) : (
                data.errorLogs.map((err) => (
                  <div
                    key={err.id}
                    className="flex items-center justify-between border-b pb-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-destructive" />
                      <span>
                        <strong>{err.source}:</strong> {err.message}
                      </span>
                    </div>
                    <Badge variant={err.resolved ? "success" : "destructive"}>
                      {err.resolved ? "Resolved" : err.level}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
