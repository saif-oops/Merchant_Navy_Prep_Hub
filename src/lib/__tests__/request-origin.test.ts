import { describe, expect, it } from "vitest";
import { hostOf, isCrossSiteWrite } from "../request-origin";

const site = { hosts: ["www.merchantnavyprephub.com"] };

describe("isCrossSiteWrite", () => {
  it("lets reads through from anywhere", () => {
    expect(isCrossSiteWrite({ ...site, method: "GET", secFetchSite: "cross-site", origin: "https://evil.example" })).toBe(false);
  });
  it("trusts Sec-Fetch-Site when the browser sends it", () => {
    expect(isCrossSiteWrite({ ...site, method: "POST", secFetchSite: "same-origin", origin: null })).toBe(false);
    expect(isCrossSiteWrite({ ...site, method: "POST", secFetchSite: "cross-site", origin: null })).toBe(true);
    expect(isCrossSiteWrite({ ...site, method: "DELETE", secFetchSite: "same-site", origin: null })).toBe(true);
  });
  it("falls back to comparing Origin with the site host", () => {
    expect(isCrossSiteWrite({ ...site, method: "POST", secFetchSite: null, origin: "https://www.merchantnavyprephub.com" })).toBe(false);
    expect(isCrossSiteWrite({ ...site, method: "POST", secFetchSite: null, origin: "https://evil.example" })).toBe(true);
    expect(isCrossSiteWrite({ ...site, method: "POST", secFetchSite: null, origin: "null" })).toBe(true);
  });
  it("accepts any of the hosts, including a comma list from a proxy", () => {
    const hosts = ["localhost:3000", "a.preview.app, www.merchantnavyprephub.com", null];
    expect(isCrossSiteWrite({ method: "PATCH", secFetchSite: null, origin: "https://www.merchantnavyprephub.com", hosts })).toBe(false);
  });
  it("lets non-browser callers (cron, webhooks) through; they send no cookie", () => {
    expect(isCrossSiteWrite({ ...site, method: "POST", secFetchSite: null, origin: null })).toBe(false);
  });
});

describe("hostOf", () => {
  it("reads the host or gives null", () => {
    expect(hostOf("https://www.merchantnavyprephub.com/")).toBe("www.merchantnavyprephub.com");
    expect(hostOf(undefined)).toBeNull();
    expect(hostOf("not a url")).toBeNull();
  });
});
