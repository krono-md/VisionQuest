const EPHEMERAL_HOST_VARS = ["RENDER", "RENDER_EXTERNAL_URL", "FLY_APP_NAME", "DYNO"];

export function isEphemeralHost(env = process.env) {
  return EPHEMERAL_HOST_VARS.some((name) => Boolean(env[name]));
}

export function resolvePhotoStorage({
  configured,
  cloudinaryReady = false,
  production = false,
  ephemeralHost = false,
}) {
  if (cloudinaryReady) return { storage: "cloudinary", ignoredLocal: false };
  const wantsLocal = configured === "local";
  const ignoredLocal = wantsLocal && (production || ephemeralHost);
  if (wantsLocal && !ignoredLocal) return { storage: "local", ignoredLocal: false };
  return { storage: "mongodb", ignoredLocal };
}