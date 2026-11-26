"use client";

import { useEffect, useId, useState } from "react";
import { Camera, UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const maxBytes = 2 * 1024 * 1024;
const accepted = ["image/jpeg", "image/png", "image/webp"];

/**
 * Profile picture control: the avatar is the file picker. Choosing an image
 * previews it at once; the form uploads it as `picture` when saved. The type
 * and size checks here only give early feedback, and the server repeats them.
 */
export function AvatarPicker({ hasPicture }: { hasPicture: boolean }) {
  const hintId = useId();
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(
    () => () => void (preview && URL.revokeObjectURL(preview)),
    [preview],
  );

  const src = preview ?? (hasPicture ? "/api/profile" : undefined);

  return (
    <div className="flex flex-wrap items-center gap-5">
      <label className="group/picker relative shrink-0 cursor-pointer rounded-full outline-none has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
        <input
          type="file"
          name="picture"
          accept={accepted.join(",")}
          aria-describedby={hintId}
          aria-invalid={error ? true : undefined}
          className="sr-only"
          onChange={(event) => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            setError(undefined);
            setPreview(undefined);
            if (!file) return;
            if (!accepted.includes(file.type)) {
              setError("Choose a JPEG, PNG, or WebP image.");
              input.value = "";
            } else if (file.size > maxBytes) {
              setError("This image is larger than 2 MB.");
              input.value = "";
            } else {
              setPreview(URL.createObjectURL(file));
            }
          }}
        />
        <span className="sr-only">
          {src ? "Change profile picture" : "Upload profile picture"}
        </span>
        <Avatar className="size-24 transition-transform duration-200 group-active/picker:scale-[.98]">
          {src && <AvatarImage key={src} src={src} alt="" />}
          <AvatarFallback className="bg-accent text-accent-foreground">
            <UserRound aria-hidden="true" className="size-9" />
          </AvatarFallback>
        </Avatar>
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center rounded-full bg-foreground/55 text-xs font-medium text-background opacity-0 transition-opacity duration-200 group-hover/picker:opacity-100"
        >
          {src ? "Change photo" : "Add photo"}
        </span>
        <span
          aria-hidden="true"
          className="absolute right-0 bottom-0 grid size-8 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-elevation-2 transition-transform duration-200 group-hover/picker:scale-105 [&_svg]:size-4"
        >
          <Camera />
        </span>
      </label>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-medium">Profile picture</p>
        <p id={hintId} className="text-xs text-muted-foreground">
          {preview
            ? "New photo selected. Save your profile to keep it."
            : "Click the photo to upload. JPEG, PNG, or WebP, up to 2 MB."}
        </p>
        {error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
