export const LOGIN_FAILURE_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_FAILURE_ALERT_THRESHOLD = 5;

export function shouldRaiseLoginAlert(
  recentFailures: number,
  alertAlreadyRaised: boolean,
): boolean {
  return Number.isInteger(recentFailures)
    && recentFailures >= LOGIN_FAILURE_ALERT_THRESHOLD
    && !alertAlreadyRaised;
}
