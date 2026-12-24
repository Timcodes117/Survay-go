"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { SettingRow, SettingsCard } from "@/components/account/parts";
import { Segmented } from "@/components/ui/segmented";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useReduceMotion } from "@/contexts/reduce-motion";
import { showToast } from "@/contexts/toast";
import { useLoad } from "@/hooks/use-load";
import {
  api,
  errorMessage,
  type FormStyle,
  type UserPreferences,
} from "@/lib/services";

type Theme = "light" | "dark" | "system";

const STYLES: Record<FormStyle, string> = {
  sections: "Sections",
  "one-at-a-time": "One at a time",
};
const SUMMARIES: Record<UserPreferences["responseSummary"], string> = {
  daily: "Daily",
  weekly: "Weekly",
  off: "Off",
};

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as T)}>
      <SelectTrigger aria-label={label} size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(options) as T[]).map((id) => (
          <SelectItem key={id} value={id}>
            {options[id]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function PreferencesSection() {
  const { theme = "system", setTheme } = useTheme();
  const motion = useReduceMotion();
  const { data, setData } = useLoad(api.preferences.get);

  const update = async (patch: Partial<UserPreferences>) => {
    if (!data) return;
    setData({ ...data, ...patch });
    try {
      await api.preferences.update(patch);
    } catch (error) {
      setData(data);
      showToast(errorMessage(error));
    }
  };
  const waiting = <Skeleton className="h-7 w-16" />;

  return (
    <>
      <SettingsCard title="How things look">
        <div className="mt-1">
          <SettingRow title="Theme" hint="Applies on this device" stack>
            <Segmented<Theme>
              label="Theme"
              value={theme as Theme}
              onChange={setTheme}
              className="max-sm:flex max-sm:[&>button]:flex-1"
              options={[
                {
                  value: "light",
                  label: (
                    <>
                      <Sun /> Light
                    </>
                  ),
                },
                {
                  value: "dark",
                  label: (
                    <>
                      <Moon /> Dark
                    </>
                  ),
                },
                {
                  value: "system",
                  label: (
                    <>
                      <Monitor /> System
                    </>
                  ),
                },
              ]}
            />
          </SettingRow>
          <SettingRow
            title="Reduce motion"
            hint="Turns off loading animations and slides"
          >
            <Switch
              aria-label="Reduce motion"
              checked={motion.on}
              onCheckedChange={motion.set}
            />
          </SettingRow>
        </div>
      </SettingsCard>
      <SettingsCard title="Defaults for new forms">
        <div className="mt-1">
          <SettingRow title="Form style" hint="You can change it per form">
            {data ? (
              <Choice
                label="Form style"
                value={data.defaultFormStyle}
                options={STYLES}
                onChange={(defaultFormStyle) =>
                  void update({ defaultFormStyle })
                }
              />
            ) : (
              waiting
            )}
          </SettingRow>
        </div>
      </SettingsCard>
      <SettingsCard title="Email me about">
        <div className="mt-1">
          <SettingRow
            title="New responses"
            hint="A summary, not one email each"
          >
            {data ? (
              <Choice
                label="New responses"
                value={data.responseSummary}
                options={SUMMARIES}
                onChange={(responseSummary) => void update({ responseSummary })}
              />
            ) : (
              waiting
            )}
          </SettingRow>
          <SettingRow
            title="Comments and mentions"
            hint="When someone replies to you"
          >
            <Switch
              aria-label="Comments and mentions"
              disabled={!data}
              checked={data?.emailComments ?? false}
              onCheckedChange={(emailComments) =>
                void update({ emailComments })
              }
            />
          </SettingRow>
          <SettingRow
            title="Delivery problems"
            hint="When a webhook stops working"
          >
            <Switch
              aria-label="Delivery problems"
              disabled={!data}
              checked={data?.emailDeliveryProblems ?? false}
              onCheckedChange={(emailDeliveryProblems) =>
                void update({ emailDeliveryProblems })
              }
            />
          </SettingRow>
        </div>
      </SettingsCard>
    </>
  );
}
