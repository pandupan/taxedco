import { youtubeVideoId } from "@/components/learning/video-url";

export function VideoPlayer({ url, title }: { url: string; title: string }) {
  const videoId = youtubeVideoId(url);
  if (videoId) {
    return (
      <iframe
        className="aspect-video w-full rounded-xl border border-border bg-black"
        src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`}
        title={title}
        width="1280"
        height="720"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }

  return (
    <video
      className="aspect-video w-full rounded-xl border border-border bg-black"
      width="1280"
      height="720"
      controls
      preload="metadata"
      aria-label={title}
    >
      <source src={url} />
      <p>
        Browser Anda tidak mendukung pemutar video. <a href={url}>Buka video</a>
        .
      </p>
    </video>
  );
}
