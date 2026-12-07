"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Save, Sliders } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface SettingRow {
  id: string;
  key: string;
  value: unknown;
  group: string;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({});

  const loadSettings = async () => {
    const res = await fetch("/api/admin/system");
    const json = await res.json();
    if (json.success) {
      setSettings(json.data.settings || []);
      const map: Record<string, string> = {};
      for (const s of json.data.settings || []) {
        map[s.key] = String(s.value);
      }
      setEdits(map);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const saveSetting = async (s: SettingRow) => {
    const raw = edits[s.key];
    let parsedValue: unknown = raw;
    if (raw === "true") parsedValue = true;
    else if (raw === "false") parsedValue = false;
    else if (!isNaN(Number(raw)) && raw.trim() !== "") parsedValue = Number(raw);

    const res = await fetch("/api/admin/system", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: s.key, value: parsedValue, group: s.group }),
    });
    if (res.ok) {
      toast.success(`Updated ${s.key}`);
      loadSettings();
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <h2 className="text-2xl font-bold">
        Platform Settings, Feature Flags &amp; Commissions
      </h2>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Sliders className="h-4 w-4 text-primary" />
            Configuration Keys
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {settings.map((s) => (
            <div
              key={s.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 last:border-0"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold">
                    {s.key}
                  </span>
                  <Badge variant="secondary" className="text-[10px]">
                    {s.group}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  className="w-44 h-9"
                  value={edits[s.key] ?? ""}
                  onChange={(e) =>
                    setEdits((p) => ({ ...p, [s.key]: e.target.value }))
                  }
                />
                <Button size="sm" onClick={() => saveSetting(s)}>
                  <Save className="h-3.5 w-3.5 mr-1" /> Save
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
