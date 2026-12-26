import { expect, test } from "vitest";
import { splitSentences } from "./sentences";

test("splits on sentence endings and trims each part", () => {
  const text = "The food was great!  Service was slow though. Would I go back? Maybe.";

  expect(splitSentences(text)).toEqual([
    "The food was great!",
    "Service was slow though.",
    "Would I go back?",
    "Maybe.",
  ]);
});

test("keeps a single sentence whole", () => {
  expect(splitSentences("Just one thought here")).toEqual(["Just one thought here"]);
});

test("treats line breaks as sentence breaks", () => {
  expect(splitSentences("First line\nSecond line")).toEqual(["First line", "Second line"]);
});

test("returns nothing for blank text", () => {
  expect(splitSentences("   \n ")).toEqual([]);
});

test("keeps the number of a list item with its sentence", () => {
  expect(splitSentences("1. Pack the box.\n2) Send it back.\nPaid in 2025. Thanks.")).toEqual([
    "1. Pack the box.",
    "2) Send it back.",
    "Paid in 2025.",
    "Thanks.",
  ]);
});

test("splits a list typed on one line before each number", () => {
  expect(splitSentences("1. Great food 2. Bad service 3. Paid 4. Never again")).toEqual([
    "1. Great food",
    "2. Bad service",
    "3. Paid",
    "4. Never again",
  ]);
  expect(splitSentences("1) Great food 2) Bad service")).toEqual([
    "1) Great food",
    "2) Bad service",
  ]);
});

test("only takes a number for a list item when the numbers count up from one", () => {
  expect(splitSentences("I ordered 2. Never arrived.")).toEqual(["I ordered 2.", "Never arrived."]);
  expect(splitSentences("1. I paid 40. Too much.")).toEqual(["1. I paid 40.", "Too much."]);
});

test("does not lose a number with nothing after it", () => {
  expect(splitSentences("How many stars? 5.")).toEqual(["How many stars?", "5."]);
});

test("keeps a title with the name after it", () => {
  expect(splitSentences("Dr. Smith was great. I saw Mrs. Lee too.\nAsk the Dr.\nBye.")).toEqual([
    "Dr. Smith was great.",
    "I saw Mrs. Lee too.",
    "Ask the Dr.",
    "Bye.",
  ]);
});

test("splits sentences typed without capital letters", () => {
  expect(splitSentences("the food was awful. the staff were kind. ok I guess")).toEqual([
    "the food was awful.",
    "the staff were kind.",
    "ok I guess",
  ]);
});

test("splits sentences with the space between them left out", () => {
  expect(splitSentences("Love it.Would buy again!Fast delivery.It's great")).toEqual([
    "Love it.",
    "Would buy again!",
    "Fast delivery.",
    "It's great",
  ]);
});

test("does not split inside a web address or a file name", () => {
  for (const sentence of [
    "I booked it on Booking.Com and Amazon.co.uk",
    "It needs Node.JS and report.PDF to work",
    "See www.shop.com for the rest",
  ]) {
    expect(splitSentences(sentence)).toEqual([sentence]);
  }
});

test("does not split after a short form or a pause", () => {
  for (const sentence of [
    "Bring snacks, drinks etc. for the trip",
    "Some rooms, e.g. the attic, were cold",
    "It opens at 9 a.m. most days",
    "Well... it was fine I suppose",
    "Man United vs. Arsenal was dull",
    "A big brand, e.g. Apple, would refund me",
    "Mt. Fuji was the best part",
    "The staff (esp. Maria) were lovely",
    "Rev. Green gave the talk",
  ]) {
    expect(splitSentences(sentence)).toEqual([sentence]);
  }
});
