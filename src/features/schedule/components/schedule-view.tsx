"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SlotCalendar } from "./slot-calendar";
import { WeeklyHours } from "./weekly-hours";

/** The doctor's schedule: upcoming times and the weekly hours that open them. */
export function ScheduleView({
  doctorId,
  verified,
}: {
  doctorId: string;
  verified: boolean;
}) {
  return (
    <Tabs defaultValue="times">
      <TabsList>
        <TabsTrigger value="times">Open times</TabsTrigger>
        <TabsTrigger value="weekly">Weekly hours</TabsTrigger>
      </TabsList>
      <TabsContent value="times">
        <SlotCalendar doctorId={doctorId} verified={verified} />
      </TabsContent>
      <TabsContent value="weekly">
        <WeeklyHours />
      </TabsContent>
    </Tabs>
  );
}
