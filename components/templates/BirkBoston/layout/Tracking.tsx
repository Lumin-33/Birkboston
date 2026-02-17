// components/templates/BirkBoston/layout/Tracking.tsx
"use client";
import FacebookInit from "@/components/tracking/FacebookInit";
import TrackPageView from "@/components/tracking/TrackPageView";

export default function BirkBostonTracking() {
  return (
    <>
      <FacebookInit namespace="solena-birkboston" sendPageView={false} />
      <TrackPageView /> {/* gère PageView + changements de route */}
    </>
  );
}
