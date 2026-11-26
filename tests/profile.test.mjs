import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import {
  prepareProfilePicture,
  profileFields,
  profilePictureLimit,
} from "../src/lib/profile.mjs";

test("profile fields trim input, require a display name, and allow removing a phone number", () => {
  assert.deepEqual(
    profileFields.parse({ displayName: "  Demo Student ", phone: "" }),
    {
      displayName: "Demo Student",
      phone: "",
    },
  );
  assert.equal(
    profileFields.safeParse({ displayName: " ", phone: "" }).success,
    false,
  );
  assert.equal(
    profileFields.safeParse({ displayName: "Demo", phone: "not a phone" })
      .success,
    false,
  );
  assert.equal(
    profileFields.safeParse({ displayName: "Demo", phone: "+880 1234567890" })
      .success,
    true,
  );
});

test("profile pictures are transcoded to bounded WebP images", async () => {
  const png = await sharp({
    create: { width: 800, height: 640, channels: 3, background: "green" },
  })
    .png()
    .toBuffer();
  const result = await prepareProfilePicture(new File([png], "profile.png"));
  const { format, width, height } = await sharp(result).metadata();
  assert.deepEqual(
    { format, width, height },
    { format: "webp", width: 512, height: 512 },
  );
});

test("profile pictures reject forged file types and oversized input", async () => {
  await assert.rejects(
    prepareProfilePicture(
      new File(["not an image"], "profile.png", { type: "image/png" }),
    ),
    /Choose a valid/,
  );
  await assert.rejects(
    prepareProfilePicture(
      new File([new Uint8Array(profilePictureLimit + 1)], "profile.webp"),
    ),
    /2 MB/,
  );
});

test("profile pictures reject real images in other formats", async () => {
  const gif = await sharp({
    create: { width: 32, height: 32, channels: 3, background: "red" },
  })
    .gif()
    .toBuffer();
  await assert.rejects(
    prepareProfilePicture(new File([gif], "profile.gif")),
    /Choose a valid JPEG, PNG, or WebP/,
  );
});
