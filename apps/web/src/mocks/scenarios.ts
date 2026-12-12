export type Scenario = "default" | "empty" | "error" | "error-write" | "slow";

export const SCENARIO_COOKIE = "mock-scenario";
export const SCENARIO_HEADER = "x-mock-scenario";

export function parseScenario(value: string | null | undefined): Scenario {
  switch (value) {
    case "empty":
    case "error":
    case "error-write":
    case "slow":
      return value;
    default:
      return "default";
  }
}

/** Сценарій можна задати заголовком `x-mock-scenario` або cookie `mock-scenario`. */
export function scenarioFromRequest(headers: Headers, cookieHeader: string | null): Scenario {
  const fromHeader = headers.get(SCENARIO_HEADER);
  if (fromHeader) return parseScenario(fromHeader);

  if (cookieHeader) {
    for (const part of cookieHeader.split(";")) {
      const [name, ...rest] = part.trim().split("=");
      if (name === SCENARIO_COOKIE) return parseScenario(rest.join("="));
    }
  }
  return "default";
}

/** Затримка 150–400 мс, щоб скелетони було видно; у сценарії slow — довша. */
export function delayFor(scenario: Scenario): number {
  if (scenario === "slow") return 1600;
  return 150 + Math.floor(Math.random() * 250);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
