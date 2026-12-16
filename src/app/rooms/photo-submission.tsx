"use client";

import { useEffect, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

type PhotoSubmissionProps = {
  roomId: string;
  roomCode: string;
  weekNumber: number;
};

type SavedPhoto = {
  object_path: string;
  mime_type: string;
  file_size_bytes: number;
  updated_at: string;
};

const BUCKET = "room-submissions";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export default function PhotoSubmission({
  roomId,
  roomCode,
  weekNumber,
}: PhotoSubmissionProps) {
  const [savedPhoto, setSavedPhoto] = useState<SavedPhoto | null>(null);
  const [savedPhotoUrl, setSavedPhotoUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    if (!selectedFile) {
      setLocalPreviewUrl("");
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setLocalPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  useEffect(() => {
    let isCurrent = true;

    async function loadMyPhoto() {
      setIsLoading(true);
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase.rpc("get_my_photo_submission", {
        p_code: roomCode,
        p_week_number: weekNumber,
      });

      if (!isCurrent) return;

      if (error) {
        console.error("Loading your photo failed:", error.message);
        setErrorMessage("Could not load your submitted photo.");
        setIsLoading(false);
        return;
      }

      const photo = data as unknown as SavedPhoto | null;
      setSavedPhoto(photo);

      if (!photo?.object_path) {
        setSavedPhotoUrl("");
        setIsLoading(false);
        return;
      }

      const { data: signed, error: signedError } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(photo.object_path, 3600);

      if (!isCurrent) return;

      if (signedError) {
        console.error("Creating private photo preview failed:", signedError.message);
        setErrorMessage("Your photo is saved, but its preview could not be loaded.");
      } else {
        setSavedPhotoUrl(signed.signedUrl);
      }
      setIsLoading(false);
    }

    void loadMyPhoto();
    return () => {
      isCurrent = false;
    };
  }, [roomCode, weekNumber]);

  function chooseFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = "";
    if (!file) return;

    setErrorMessage("");
    setStatusMessage("");

    if (!ALLOWED_TYPES.has(file.type)) {
      setSelectedFile(null);
      setErrorMessage("Choose a JPEG, PNG, WebP, HEIC, or HEIF image.");
      return;
    }

    if (file.size < 1 || file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setErrorMessage("The photo must be smaller than 10 MB.");
      return;
    }

    setSelectedFile(file);
  }

  async function refreshSavedPhoto() {
    const supabase = createBrowserSupabaseClient();
    const { data, error } = await supabase.rpc("get_my_photo_submission", {
      p_code: roomCode,
      p_week_number: weekNumber,
    });

    if (error) throw error;

    const photo = data as unknown as SavedPhoto | null;
    setSavedPhoto(photo);

    if (!photo?.object_path) {
      setSavedPhotoUrl("");
      return;
    }

    const { data: signed, error: signedError } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(photo.object_path, 3600);

    if (signedError) throw signedError;
    setSavedPhotoUrl(signed.signedUrl);
  }

  async function uploadPhoto() {
    if (!selectedFile || isUploading) return;

    setIsUploading(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      const supabase = createBrowserSupabaseClient();
      const { data: authData, error: authError } = await supabase.auth.getUser(); const debugPath = `${roomId}/${authData.user?.id ?? "missing-user"}/${weekNumber}/photo`; const { data: policyAllows, error: policyError } = await supabase.rpc( "can_upload_room_photo_object_path", { p_name: debugPath } ); console.info("photo upload policy check", { hasUser: Boolean(authData.user), authError: authError?.message ?? null, policyAllows, policyError: policyError?.message ?? null, });
      if (authError || !authData.user) {
        throw new Error("Please sign in before submitting a photo.");
      }

      const objectPath = `${roomId}/${authData.user.id}/${weekNumber}/photo`;
      
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(objectPath, selectedFile, {
          upsert: true,
          contentType: selectedFile.type,
          cacheControl: "3600",
        });

      if (uploadError) throw uploadError;

      const { error: saveError } = await supabase.rpc("save_room_photo_submission", {
        p_code: roomCode,
        p_week_number: weekNumber,
        p_object_path: objectPath,
        p_mime_type: selectedFile.type,
        p_file_size_bytes: selectedFile.size,
      });

      if (saveError) throw saveError;

      setSelectedFile(null);
      await refreshSavedPhoto();
      setStatusMessage(savedPhoto ? "Your photo was replaced." : "Your photo was submitted.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown upload error";
      console.error("Photo upload failed:", message);
      setErrorMessage(
        message.includes("not") || message.includes("assignment")
          ? message
          : "Could not submit the photo. Check your connection and try again."
      );
    } finally {
      setIsUploading(false);
    }
  }

  const previewUrl = localPreviewUrl || savedPhotoUrl;

  return (
    <section className="flex flex-col gap-3 rounded border p-4">
      <h3 className="text-lg font-semibold">Your photo submission</h3>
      <p className="text-sm text-gray-600">
        Your theme is private. Other players see your photo without your identity during voting; results appear when the cycle ends.
      </p>

      {isLoading ? (
        <p className="text-sm text-gray-600">Loading your submission…</p>
      ) : savedPhoto && !selectedFile ? (
        <p className="text-sm text-green-700">You have submitted a photo. You can replace it before the week ends.</p>
      ) : null}

      {previewUrl && (
        <img
          src={previewUrl}
          alt={selectedFile ? "Selected photo preview" : "Your private submitted photo"}
          className="max-h-96 max-w-full self-start rounded border object-contain"
        />
      )}

      <div className="flex flex-wrap gap-3">
        <label className="cursor-pointer rounded border px-4 py-2">
          Take a photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={chooseFile}
            className="sr-only"
          />
        </label>
        <label className="cursor-pointer rounded border px-4 py-2">
          Choose from gallery
          <input
            type="file"
            accept="image/*"
            onChange={chooseFile}
            className="sr-only"
          />
        </label>
      </div>

      {selectedFile && (
        <>
          <p className="text-sm">Selected: {selectedFile.name}</p>
          <button
            type="button"
            onClick={uploadPhoto}
            disabled={isUploading}
            className="self-start rounded bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            {isUploading
              ? "Uploading…"
              : savedPhoto
                ? "Replace photo"
                : "Submit photo"}
          </button>
        </>
      )}

      {errorMessage && (
        <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">
          {errorMessage}
        </p>
      )}
      {statusMessage && <p role="status" className="text-sm text-green-700">{statusMessage}</p>}
    </section>
  );
}