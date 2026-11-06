import assert from "node:assert/strict";
import test from "node:test";
import { youtubeVideoId } from "./video-url.ts";

test("recognizes the supplied YouTube reference and common embed links", () => {
  for (const url of [
    "https://youtu.be/yyKdTxqHKMc?si=example",
    "https://www.youtube.com/watch?v=yyKdTxqHKMc",
    "https://www.youtube-nocookie.com/embed/yyKdTxqHKMc?rel=0",
    "https://youtube.com/shorts/yyKdTxqHKMc",
  ])
    assert.equal(youtubeVideoId(url), "yyKdTxqHKMc");
});

test("rejects malformed IDs, unrelated hosts, and non-URL input", () => {
  for (const url of [
    "not a URL",
    "https://youtube.com.evil.example/watch?v=yyKdTxqHKMc",
    "https://youtu.be/too-short",
    "https://youtube.com/watch?v=yyKdTxqHKMc%3Cscript%3E",
    "https://res.cloudinary.com/demo/video/upload/example.mp4",
  ])
    assert.equal(youtubeVideoId(url), null);
});
