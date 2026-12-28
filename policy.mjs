// Public pages only. This list is deliberately closed to external input.
export const origin = "https://quantura.studio";
export const galleries = Object.freeze(["images", "videos"]);
export const directories = Object.freeze(["devices", "agents/infrastructure"]);
export const paths = Object.freeze([...galleries, ...directories].map(key => "/studio/" + key));

export function allowed(raw, method, resource) {
  if (method !== "GET") return false;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.origin !== origin || url.username || url.password || url.hash) return false;
  if (resource === "document") return paths.includes(url.pathname) && !url.search;
  if (!/^[A-Za-z0-9._/-]+$/.test(url.pathname) || url.pathname.includes("//")) return false;
  if (!/^(?:|\?v=[A-Za-z0-9._-]{1,80})$/.test(url.search)) return false;
  return !/^\/(?:api|auth|account|_next|\.well-known)\//i.test(url.pathname)
    && ["script", "stylesheet", "font", "image", "media", "fetch", "xhr"].includes(resource)
    && /\.(?:m?js|css|woff2?|ttf|webp|png|svg|jpeg|jpg|ico|gif|mp4|json)$/.test(url.pathname);
}

export function viewport(width) {
  if (![393, 1440].includes(width)) throw new RangeError("Unsupported viewport");
  return {
    viewport: {width, height:width === 393 ? 852 : 960},
    colorScheme:width === 393 ? "light" : "dark",
    locale:"en-US", timezoneId:"UTC", serviceWorkers:"block", reducedMotion:"reduce",
  };
}
