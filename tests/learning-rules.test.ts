import test from "node:test";
import assert from "node:assert/strict";
import { gradeQuiz, canTakePostTest } from "../lib/learning-rules";
import { validMediaUrl } from "../lib/validation";

const questions = Array.from({ length: 10 }, (_, i) => ({
  id: `q${i}`,
  answer: 1,
  options: ["A", "B", "C", "D"],
}));

test("grading requires every valid answer and calculates the pass threshold on the server", () => {
  const answers = Object.fromEntries(
    questions.map((q, i) => [q.id, i < 7 ? 1 : 0]),
  );
  assert.deepEqual(gradeQuiz(questions, answers), { score: 70, passed: true });
  answers.q6 = 0;
  assert.deepEqual(gradeQuiz(questions, answers), { score: 60, passed: false });
  assert.throws(() => gradeQuiz(questions, {}));
  assert.throws(() => gradeQuiz([], {}));
  assert.throws(() => gradeQuiz(questions, { ...answers, q0: 4 }));
  assert.throws(() => gradeQuiz(questions, { ...answers, q0: -1 }));
  assert.throws(() => gradeQuiz(questions, { ...answers, q0: 0.5 }));
  const swapped = { ...answers, extraneous: 1 };
  delete (swapped as Record<string, number>).q0;
  assert.throws(() => gradeQuiz(questions, swapped));
});

test("post-test requires pre-test plus all lessons from this course, with at least one lesson", () => {
  assert.equal(canTakePostTest(false, ["one"], ["one"]), false);
  assert.equal(canTakePostTest(true, [], []), false);
  assert.equal(
    canTakePostTest(true, ["one", "two"], ["one", "foreign"]),
    false,
  );
  assert.equal(canTakePostTest(true, ["one", "two"], ["two", "one"]), true);
});

test("media only accepts the owned Cloudinary cloud, supplied local files, and video providers", () => {
  assert.equal(validMediaUrl("/assets/images/course-tax.webp", "image"), true);
  assert.equal(
    validMediaUrl(
      "https://res.cloudinary.com/dnfj9dlxr/image/upload/v1/profile.webp",
      "image",
    ),
    true,
  );
  assert.equal(validMediaUrl("https://youtu.be/yyKdTxqHKMc", "video"), true);
  for (const url of [
    "javascript:alert(1)",
    "http://res.cloudinary.com/dnfj9dlxr/image/upload/a",
    "https://evil.example/a.jpg",
    "/assets/images/../../secret.webp",
    "https://res.cloudinary.com/other/image/upload/a",
  ]) {
    assert.equal(validMediaUrl(url, "image"), false, url);
  }
});
