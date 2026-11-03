import type {
  SelfTestInput,
  SelfTestOptionsInput,
  SelfTestOptionsReply,
  SelfTestReply,
} from "../../shared/masar";
import {
  getBookQuestionOptions,
  selectBookQuestions,
} from "./question-bank";

/** Deterministic book-bank selection; never generates or supplements items. */
export function createSelfTest(input: SelfTestInput): SelfTestReply {
  return selectBookQuestions(input);
}

/** Lists only skills and level counts found in the matching printed bank. */
export function createSelfTestOptions(
  input: SelfTestOptionsInput
): SelfTestOptionsReply {
  return getBookQuestionOptions(input);
}
