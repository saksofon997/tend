import { describe, expect, it } from "bun:test";
import { setLocale } from "../../src/i18n";
import { ApiError } from "../../src/services/apiError";
import {
  getActionErrorMessage,
  getErrorMessage,
  isNetworkFailureMessage,
  toNetworkApiError,
} from "../../src/utils/networkError";

describe("networkError", () => {
  it("detects Android java.io network failures", () => {
    expect(
      isNetworkFailureMessage("java.io.IOException: Failed to connect to /192.168.1.64:3000"),
    ).toBe(true);
  });

  it("maps raw network failures to friendly API errors", () => {
    const error = toNetworkApiError(
      new Error("java.io.IOException: Failed to connect to /192.168.1.64:3000"),
      "http://192.168.0.194:3000",
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe(
      "Could not reach http://192.168.0.194:3000. Check the API URL and server.",
    );
  });

  it("returns fallback copy instead of raw platform errors", () => {
    expect(
      getErrorMessage(
        new Error("java.io.IOException: Failed to connect to /192.168.1.64:3000"),
        "Could not load items",
      ),
    ).toBe("Could not load items");
    expect(getErrorMessage(new TypeError("Failed to fetch"), "Could not load activity")).toBe(
      "Could not load activity",
    );
  });

  it("asks to check the connection in the chosen language when offline", () => {
    const offline = toNetworkApiError(new Error("Network request failed"), "https://example.com");

    expect(getActionErrorMessage(offline)).toBe("Check your connection, then try again.");
    setLocale("sr");
    expect(getActionErrorMessage(offline)).toBe("Proveri internet vezu, pa pokušaj ponovo.");
    setLocale("en");
  });

  it("keeps what the server said when it answered", () => {
    expect(getActionErrorMessage(new ApiError("Item not found", 404))).toBe("Item not found");
  });
});
