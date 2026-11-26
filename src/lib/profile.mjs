import sharp from "sharp";
import { z } from "zod";

export const profilePictureLimit = 2 * 1024 * 1024;

export const profileFields = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Enter a display name.")
    .max(100, "Use at most 100 characters for your name."),
  phone: z
    .string()
    .trim()
    .max(30, "Use at most 30 characters for your phone number.")
    .refine(
      (value) =>
        !value ||
        (/^\+?[\d .()\-]+$/.test(value) &&
          value.replace(/\D/g, "").length >= 7 &&
          value.replace(/\D/g, "").length <= 15),
      "Enter a phone number with 7 to 15 digits.",
    ),
});

/** @param {File} file */
export async function prepareProfilePicture(file) {
  if (file.size > profilePictureLimit)
    throw new Error("Choose an image of 2 MB or less.");
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 16_000_000,
    });
    const { format, pages } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "") || (pages ?? 1) > 1) {
      throw new Error("Unsupported image");
    }
    return await image
      .rotate()
      .resize(512, 512, { fit: "cover", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new Error(
      "Choose a valid JPEG, PNG, or WebP image up to 16 megapixels.",
    );
  }
}
