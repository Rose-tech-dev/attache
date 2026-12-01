import { headers } from "next/headers";

const PREFERENCE_SCRIPT = `
(function () {
  function read(name) {
    var part = document.cookie.split("; ").find(function (item) { return item.indexOf(name + "=") === 0; });
    try { return part ? decodeURIComponent(part.slice(name.length + 1)) : null; } catch (e) { return null; }
  }
  function applyTheme() {
    var theme = read("theme");
    document.documentElement.classList.toggle("dark", theme === "dark" || (theme !== "light" && theme !== "dark" && window.matchMedia("(prefers-color-scheme: dark)").matches));
  }
  try {
    applyTheme();
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
    var preferences = JSON.parse(read("attache-preferences") || "{}") || {};
    var root = document.documentElement;
    root.dataset.density = preferences.density === "compact" ? "compact" : "comfortable";
    root.dataset.textSize = preferences.textSize === "large" ? "large" : "default";
    root.dataset.motion = preferences.motion === "reduced" ? "reduced" : "system";
  } catch (e) {}
})();
`;
export async function ThemeScript() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: PREFERENCE_SCRIPT }} />;
}
