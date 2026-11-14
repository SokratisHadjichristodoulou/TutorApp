"use client";

import { useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { finishSetup, saveSettings } from "@/lib/actions/settings";
import { CURRENCIES, moneyInput } from "@/lib/money";
import { COMMON_TIMEZONES, zoneCity } from "@/lib/time";

export type ProfileValues = {
  name: string;
  timezone: string;
  currency: string;
  rateCents: number;
  lessonMinutes: number;
  meetingUrl: string | null;
  paymentNote: string | null;
};

const LENGTHS = [30, 45, 60, 75, 90, 120];
const noSubscription = () => () => {};

/** Used twice: once as first-run setup, then as the settings page. */
export function ProfileForm({ values, firstRun }: { values: ProfileValues; firstRun?: boolean }) {
  // On first run the server cannot know where the tutor is; the browser does.
  const detected = useSyncExternalStore(
    noSubscription,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || values.timezone,
    () => values.timezone,
  );
  const [chosen, setTimezone] = useState<string | null>(null);
  const timezone = chosen ?? (firstRun ? detected : values.timezone);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const zones = COMMON_TIMEZONES.includes(timezone) ? COMMON_TIMEZONES : [timezone, ...COMMON_TIMEZONES];
  const lengths = LENGTHS.includes(values.lessonMinutes)
    ? LENGTHS
    : [...LENGTHS, values.lessonMinutes].sort((a, b) => a - b);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = firstRun ? await finishSetup(form) : await saveSettings(form);
      if (result && !result.ok) return setError(result.error);
      if (!firstRun) toast.success("Settings saved");
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <FormError message={error} />

      <Field label="Your name" htmlFor="set-name" hint="Families see this on their page and in messages.">
        <Input id="set-name" name="name" required maxLength={80} defaultValue={values.name} autoComplete="name" />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Currency" htmlFor="set-currency">
          <Select id="set-currency" name="currency" defaultValue={values.currency}>
            {CURRENCIES.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Time zone" htmlFor="set-zone" hint="Lesson times are shown in this zone.">
          <Select
            id="set-zone"
            name="timezone"
            value={timezone}
            onChange={(event) => setTimezone(event.target.value)}
          >
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zoneCity(zone)} ({zone.split("/")[0]})
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Hourly rate"
          htmlFor="set-rate"
          hint="Used to price new lessons. You can set a different rate per student."
        >
          <Input
            id="set-rate"
            name="rate"
            inputMode="decimal"
            autoComplete="off"
            placeholder="45"
            defaultValue={values.rateCents ? moneyInput(values.rateCents) : ""}
          />
        </Field>
        <Field label="Usual lesson length" htmlFor="set-minutes">
          <Select id="set-minutes" name="lessonMinutes" defaultValue={values.lessonMinutes}>
            {lengths.map((value) => (
              <option key={value} value={value}>
                {value} minutes
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="Your meeting link"
        htmlFor="set-link"
        optional
        hint="Your personal Zoom, Google Meet or Teams room. It becomes the Join button on every lesson."
      >
        <Input
          id="set-link"
          name="meetingUrl"
          type="text" autoCapitalize="none" spellCheck={false}
          inputMode="url"
          autoComplete="off"
          placeholder="https://"
          defaultValue={values.meetingUrl ?? ""}
        />
      </Field>

      <Field
        label="How families pay you"
        htmlFor="set-pay"
        optional
        hint="Shown next to the balance on each family page, and added to payment reminders."
      >
        <Textarea
          id="set-pay"
          name="paymentNote"
          rows={3}
          maxLength={600}
          placeholder="Bank transfer to NL00 BANK 0123 4567 89, or cash at the lesson."
          defaultValue={values.paymentNote ?? ""}
        />
      </Field>

      <div>
        <Button type="submit" size={firstRun ? "lg" : "md"} loading={pending} className={firstRun ? "w-full sm:w-auto" : undefined}>
          {firstRun ? "Start using TutorApp" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
