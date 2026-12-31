import { Codec } from "purify-ts/Codec";
import { Left, Right } from "purify-ts/Either";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const GoalId = Codec.custom<string>({
  decode: (value) => typeof value === "string" && uuid.test(value) ? Right(value) : Left("Invalid goal identifier"),
  encode: (value) => value,
});
