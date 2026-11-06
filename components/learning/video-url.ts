export function youtubeVideoId(value: string): string | null {
  try {
    const url = new URL(value);
    let id: string | null = null;
    if (url.hostname === "youtu.be") {
      id = url.pathname.split("/")[1] || null;
    } else if (
      [
        "youtube.com",
        "www.youtube.com",
        "youtube-nocookie.com",
        "www.youtube-nocookie.com",
      ].includes(url.hostname)
    ) {
      id =
        url.searchParams.get("v") ||
        (/^\/(?:embed|shorts)\//.test(url.pathname)
          ? url.pathname.split("/")[2]
          : null);
    }
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
