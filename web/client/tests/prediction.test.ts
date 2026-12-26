import { Body, type Command, decodeCommand, idle, Level, openPlace, TICK, type Traits } from "@bumstars/shared";
import { expect, it } from "vitest";
import { Prediction } from "../src/play/prediction.ts";

const TRAITS: Traits = { speed: 7, gravity: 1, dodge: 1, extraJumps: 0, radius: 0.5, tall: 2.1, attacking: false };
/** Steps that a message takes in one direction: 100 milliseconds. */
const LATENCY = 6;

it("guesses your movement exactly, up the stairs, jumping and dodging, although answers come late", () => {
  const level = new Level(openPlace("hub").map), server = new Body(), prediction = new Prediction(level);
  server.place = { x: 0, y: 0.3, z: 8 };
  const toServer: Command[] = [], answers: { body: Body; sequence: number }[] = [];
  let furthest = 0;
  prediction.correct({ ...server }, TRAITS, 0, true);
  for (let step = 1; step <= 420; step++) {
    const order = { ...idle(), moveZ: -1, moveX: Math.sin(step / 40) * 0.3, jump: step % 90 === 0, dodge: step === 200 };
    toServer.push(decodeCommand(prediction.step(order))!.command);
    if (step > LATENCY) {
      server.step(toServer[step - LATENCY - 1], TRAITS, level, TICK);
      const body = new Body();
      body.copyFrom(server);
      answers.push({ body, sequence: step - LATENCY });
    }
    const answer = answers[answers.length - 1 - LATENCY];
    if (answer && step % 3 === 0) {
      const before = prediction.body.place;
      prediction.correct(answer.body, TRAITS, answer.sequence, true);
      const { place } = prediction.body;
      furthest = Math.max(furthest, Math.hypot(place.x - before.x, place.y - before.y, place.z - before.z));
    }
  }
  expect(prediction.body.place.y).toBeGreaterThan(4.5);
  expect(furthest).toBeLessThan(0.001);
});
