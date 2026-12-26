import type { AreaCheckResult } from "@/lib/power-cuts/check";
import type { Operator } from "@/lib/power-cuts/schema";

export const POWER_CUT_CHECK_EVENT = "power_cut_check" as const;

export const POWER_CUT_CHECK_OUTCOMES = ["match", "clear", "uncovered", "not_found", "unavailable"] as const;
export type PowerCutCheckOutcome = (typeof POWER_CUT_CHECK_OUTCOMES)[number];

export const POWER_CUT_CHECK_OPERATORS = ["ukpn", "nged", "npg", "other", "unknown"] as const;
export type PowerCutCheckOperator = (typeof POWER_CUT_CHECK_OPERATORS)[number];

export type PowerCutCheckProps = {
  outcome: PowerCutCheckOutcome;
  operator: PowerCutCheckOperator;
};

function operatorProp(operator: Operator): PowerCutCheckOperator {
  switch (operator) {
    case "ukpn":
    case "nged":
    case "npg":
      return operator;
    case "enw":
    case "spen":
    case "ssen":
    case "nie":
      return "other";
    default: {
      const exhaustive: never = operator;
      return exhaustive;
    }
  }
}

/** Categorical props only. Never include the postcode, sector or outward code. */
export function powerCutCheckProps(result: AreaCheckResult): PowerCutCheckProps | null {
  switch (result.status) {
    case "invalid":
      return null;
    case "unavailable":
      return { outcome: "unavailable", operator: "unknown" };
    case "unknown":
    case "needs_full_postcode":
      return { outcome: "not_found", operator: "unknown" };
    case "uncovered":
      return { outcome: "uncovered", operator: operatorProp(result.operator) };
    case "clear":
      return { outcome: "clear", operator: operatorProp(result.operator) };
    case "affected":
      return { outcome: "match", operator: operatorProp(result.operator) };
    default: {
      const exhaustive: never = result;
      return exhaustive;
    }
  }
}
