"use client";

import "@livekit/components-styles";
import {
  ControlBar,
  GridLayout,
  LiveKitRoom,
  ParticipantTile,
  RoomAudioRenderer,
  useTracks,
  ConnectionStateToast,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import { PhoneCall, Video } from "lucide-react";
import { useState } from "react";
import { FormError } from "@/components/shared/form-error";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { useRoomToken } from "../api";

function Stage({ video }: { video: boolean }) {
  const tracks = useTracks(
    video
      ? [
          { source: Track.Source.Camera, withPlaceholder: true },
          { source: Track.Source.ScreenShare, withPlaceholder: false },
        ]
      : [{ source: Track.Source.Microphone, withPlaceholder: true }],
    { onlySubscribed: false },
  );
  return (
    <div className="flex h-full flex-col">
      <GridLayout tracks={tracks} className="min-h-0 flex-1">
        <ParticipantTile />
      </GridLayout>
      <ControlBar
        variation="minimal"
        controls={{
          camera: video,
          screenShare: video,
          chat: false,
          microphone: true,
          leave: true,
        }}
      />
    </div>
  );
}

/** Video or voice call through LiveKit. The token comes from the backend for this consultation only. */
export function CallStage({
  consultationId,
  video,
  onLeft,
}: {
  consultationId: string;
  video: boolean;
  onLeft?: () => void;
}) {
  const token = useRoomToken(consultationId);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    setError(null);
    try {
      await token.mutateAsync();
      setJoined(true);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (!joined || !token.data) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-4 rounded-card bg-ink px-6 py-10 text-center text-white">
        <span className="flex size-12 items-center justify-center rounded-full bg-white/10">
          {video ? (
            <Video className="size-6" aria-hidden />
          ) : (
            <PhoneCall className="size-6" aria-hidden />
          )}
        </span>
        <div className="flex max-w-sm flex-col gap-1">
          <p className="text-subtitle font-semibold">
            {video
              ? "Ready for your video call?"
              : "Ready for your voice call?"}
          </p>
          <p className="text-body-sm text-white/80">
            Your browser will ask to use your{" "}
            {video ? "camera and microphone" : "microphone"}. Use headphones for
            the clearest sound.
          </p>
        </div>
        <FormError message={error} className="max-w-sm" />
        <Button
          size="lg"
          onClick={join}
          loading={token.isPending}
          className="bg-white text-ink hover:bg-white/90"
        >
          Join call
        </Button>
      </div>
    );
  }

  return (
    <div
      data-lk-theme="default"
      className="h-full min-h-[360px] overflow-hidden rounded-card"
    >
      <LiveKitRoom
        serverUrl={token.data.url}
        token={token.data.token}
        connect
        video={video && token.data.allowVideo}
        audio
        onDisconnected={() => {
          setJoined(false);
          onLeft?.();
        }}
        onError={(e) => setError(e.message)}
        className="h-full"
      >
        <Stage video={video && token.data.allowVideo} />
        <RoomAudioRenderer />
        <ConnectionStateToast />
      </LiveKitRoom>
    </div>
  );
}
