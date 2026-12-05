import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const [fixtures, output] = process.argv.slice(2);
if (!fixtures || !output) throw new Error("Usage: node phase5-browser.mjs FIXTURES OUTPUT");
const ui = "http://127.0.0.1:18792";
const api = "http://127.0.0.1:18791";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });
const results = [];

async function upload(page, name, buffer) {
  await page.getByLabel("Upload file", { exact: true }).setInputFiles(buffer
    ? { name, mimeType: name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream", buffer }
    : path.join(fixtures, name));
}

async function library(page, width) {
  if (width === 390) {
    await page.getByRole("button", { name: "Library", exact: true }).click();
    return page.getByRole("dialog", { name: "Document library" });
  }
  return page.getByRole("complementary", { name: "Document library" });
}

async function ask(page, question, scope, history) {
  const sent = page.waitForRequest((request) => request.url() === `${api}/query/stream` && request.method() === "POST");
  await page.getByRole("textbox", { name: "Question" }).fill(question);
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  const request = await sent;
  const payload = request.postDataJSON();
  assert.equal(payload.document_id, scope);
  if (history) assert(payload.history.some((entry) => entry.content === history));
  const response = await request.response();
  assert(response.headers()["content-type"].startsWith("text/event-stream"));
  await page.locator(".message").last().locator(".message-actions").waitFor();
}

async function checkContrast(page, selectors) {
  const readings = await page.evaluate((selectors) => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const pixels = (css) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = css;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const mix = (upper, lower) => upper.slice(0, 3).map((channel, i) => (channel * upper[3] + lower[i] * (255 - upper[3])) / 255);
    const lum = (rgb) => rgb.map((value) => value / 255).map((value) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2)
      .reduce((total, value, i) => total + value * [.2126, .7152, .0722][i], 0);
    return Object.fromEntries(selectors.map((selector) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`Missing contrast target ${selector}`);
      const ancestors = [];
      for (let node = element; node; node = node.parentElement) ancestors.unshift(node);
      const background = ancestors.reduce((color, node) => mix(pixels(getComputedStyle(node).backgroundColor), color), [255, 255, 255]);
      const foreground = pixels(getComputedStyle(element).color);
      const pair = (surface) => {
        const first = lum(mix(foreground, surface));
        const second = lum(surface);
        return (Math.max(first, second) + .05) / (Math.min(first, second) + .05);
      };
      let ratio = pair(background);
      if (element.closest(".hero") && getComputedStyle(element).backgroundColor === "rgba(0, 0, 0, 0)") {
        const probe = document.createElement("span");
        probe.style.color = "var(--glow)";
        element.append(probe);
        ratio = Math.min(ratio, pair(pixels(getComputedStyle(probe).color).slice(0, 3)));
        probe.remove();
      }
      if (parseFloat(getComputedStyle(element).fontSize) < 14) throw new Error(`Text below 14px at ${selector}`);
      return [selector, Number(ratio.toFixed(2))];
    }));
  }, selectors);
  for (const [selector, ratio] of Object.entries(readings)) assert(ratio >= 4.5, `${selector} contrast ${ratio}:1`);
  return readings;
}

async function noOverflow(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight));
}

const question = "When did the harbor gate reopen?";
try {
  for (const width of [1920, 1366, 390]) for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : width === 1920 ? 1080 : 850 }, colorScheme: theme, reducedMotion: "reduce" });
    const page = await context.newPage();
    const key = `${width}-${theme}`;
    const checks = [];
    try {
      await page.goto(ui);
      await page.getByRole("button", { name: "Upload a document", exact: true }).waitFor();
      assert(await page.getByRole("button", { name: `Switch to ${theme === "dark" ? "light" : "dark"} mode` }).isVisible());
      await noOverflow(page);
      const emptyContrast = await checkContrast(page, [".hero h2", ".hero p", ".hero .accent"]);
      await page.screenshot({ path: path.join(output, `${key}-empty.png`) });
      await upload(page, "scan.pdf");
      await page.getByText(/no extractable text/).waitFor();
      const errorContrast = await checkContrast(page, [".notice-error span"]);
      await upload(page, "large.bin", Buffer.alloc(33000));
      await page.getByText(/exceeds the size limit/).waitFor();
      await upload(page, "unsupported.bin", Buffer.from("Unsupported format"));
      await page.getByText(/Supported formats are PDF/).waitFor();
      checks.push("scanned / oversized / unsupported");
      await upload(page, "harbor.pdf");
      await page.getByRole("progressbar", { name: "Indexing progress" }).waitFor();
      await page.getByText("harbor.pdf is ready.").waitFor();
      await upload(page, "harbor.pdf");
      await page.getByText("harbor.pdf is already indexed.").waitFor();
      checks.push("upload / job progress / duplicate");
      const docs = await (await fetch(`${api}/documents`)).json();
      const id = docs.documents[0].document_id;
      if (width === 1920 && theme === "light") {
        const streamed = await fetch(`${api}/query/stream`, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, document_id: id }) });
        const wire = await streamed.text();
        assert(wire.includes("event: final") && wire.split("event: token").length > 2);
      }
      await ask(page, question, null);
      await page.getByText("Tuesday", { exact: true }).last().waitFor();
      const panel = await library(page, width);
      const libraryContrast = await checkContrast(page, [width === 390 ? ".drawer .document-select small" : ".sidebar .document-select small"]);
      await panel.getByRole("button", { name: /harbor\.pdf.*chunk/ }).click();
      await ask(page, question, id);
      await ask(page, "Who did it?", id, question);
      await page.getByText("Mira Solano", { exact: true }).last().waitFor();
      checks.push("unscoped / scoped / SSE / follow-up");
      await page.getByRole("button", { name: "Helpful", exact: true }).last().click();
      await page.locator('.message-actions [aria-pressed="true"]').waitFor();
      await page.getByRole("button", { name: "Copy", exact: true }).last().click();
      await page.getByText("Answer copied.").waitFor();
      await noOverflow(page);
      const contrast = await checkContrast(page, [".brand", ".chat-heading p", ".answer .markdown p", ".hint", ".citation", ".composer .accent"]);
      await page.screenshot({ path: path.join(output, `${key}.png`) });
      await page.getByRole("button", { name: "harbor.pdf · Page 2" }).last().click();
      await page.getByText("Cited text highlighted").waitFor();
      assert(await page.getByLabel("PDF page 2").evaluate((canvas) => canvas.width > 200));
      const viewerContrast = await checkContrast(page, [".viewer h2", ".pdf-controls span"]);
      await page.screenshot({ path: path.join(output, `${key}-citation.png`) });
      await page.getByRole("button", { name: "Close dialog" }).click();
      await ask(page, "What is the mass of Mars?", id);
      await page.locator(".no-answer").waitFor();
      await page.reload();
      await (await library(page, width)).getByRole("button", { name: /harbor\.pdf.*chunk/ }).click();
      await page.getByText("Mira Solano", { exact: true }).waitFor();
      checks.push("citation page 2 / highlight / no-answer / history / copy / feedback");
      const replacement = await readFile(path.join(fixtures, "replacement.pdf"));
      await upload(page, "harbor.pdf", replacement);
      await page.getByRole("dialog", { name: "Replace or keep?" }).getByRole("button", { name: "Keep existing" }).click();
      assert((await (await fetch(`${api}/documents`)).json()).documents.some((doc) => doc.document_id === id));
      await upload(page, "harbor.pdf", replacement);
      await page.getByRole("button", { name: "Replace document" }).click();
      await page.getByText("harbor.pdf is ready.").waitFor();
      assert(!(await (await fetch(`${api}/documents`)).json()).documents.some((doc) => doc.document_id === id));
      await (await library(page, width)).getByRole("button", { name: "Delete harbor.pdf" }).click();
      await page.getByRole("dialog", { name: "Delete document?" }).getByRole("button", { name: "Delete document" }).click();
      await page.getByText("harbor.pdf was deleted.").waitFor();
      await page.getByRole("button", { name: `Switch to ${theme === "dark" ? "light" : "dark"} mode` }).click();
      assert.equal(await page.locator(".viewport").getAttribute("data-theme"), theme === "dark" ? "light" : "dark");
      checks.push("keep / replace / delete / manual theme / no page overflow");
      results.push({ width, theme, status: "pass", checks, contrast: { ...emptyContrast, ...errorContrast, ...libraryContrast, ...contrast, ...viewerContrast } });
      console.log(`PASS ${key} (${Math.min(...Object.values(contrast))}:1 minimum sampled chat contrast)`);
    } catch (error) {
      await page.screenshot({ path: path.join(output, `${key}-failure.png`) });
      throw error;
    } finally { await context.close(); }
  }

  const demo = await browser.newContext({ viewport: { width: 1366, height: 850 }, colorScheme: "dark", recordVideo: { dir: output, size: { width: 1200, height: 746 } } });
  const page = await demo.newPage();
  const video = page.video();
  await page.goto(ui);
  await page.getByRole("button", { name: "Upload a document", exact: true }).waitFor();
  await page.waitForTimeout(900);
  await upload(page, "harbor.pdf");
  await page.getByText("harbor.pdf is ready.").waitFor();
  await (await library(page, 1366)).getByRole("button", { name: /harbor\.pdf.*chunk/ }).click();
  await page.getByRole("textbox", { name: "Question" }).pressSequentially(question, { delay: 24 });
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await page.getByRole("button", { name: "harbor.pdf · Page 2" }).click();
  await page.getByText("Cited text highlighted").waitFor();
  await page.waitForTimeout(1300);
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Delete harbor.pdf" }).click();
  await page.getByRole("button", { name: "Delete document", exact: true }).click();
  await page.getByText("harbor.pdf was deleted.").waitFor();
  await page.waitForTimeout(650);
  await demo.close();
  await video.saveAs(path.join(output, "workspace-flow.webm"));
  await video.delete();

  const scrolling = await browser.newContext({ viewport: { width: 1366, height: 850 } });
  const scrollPage = await scrolling.newPage();
  await scrollPage.goto(ui);
  await scrollPage.getByRole("button", { name: "Upload a document", exact: true }).waitFor();
  await upload(scrollPage, "harbor.pdf");
  await scrollPage.getByText("harbor.pdf is ready.").waitFor();
  await ask(scrollPage, question, null);
  const longAnswer = ask(scrollPage, "Write a long answer.", null);
  await scrollPage.waitForFunction(() => {
    const list = document.querySelector(".message-list");
    return list.scrollHeight - list.clientHeight > 100;
  });
  await scrollPage.locator(".message-list").evaluate((list) => { list.scrollTop = 0; });
  await longAnswer;
  assert(await scrollPage.locator(".message-list").evaluate((list) => list.scrollTop < 70));
  await scrollPage.getByRole("button", { name: "Jump to latest" }).click();
  assert(await scrollPage.locator(".message-list").evaluate((list) => list.scrollHeight - list.scrollTop - list.clientHeight < 70));
  await scrolling.close();

  const limit = await browser.newContext();
  const limitPage = await limit.newPage();
  await limitPage.goto(ui);
  for (let i = 0; i < 45; i++) {
    const response = await fetch(`${api}/query`, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document_id: "missing", question: "Test limit" }) });
    if (response.status === 429) break;
    assert(response.ok);
  }
  await limitPage.getByRole("textbox", { name: "Question" }).fill("Try after the rate limit");
  await limitPage.getByRole("button", { name: "Ask", exact: true }).click();
  await limitPage.getByText(/Too many questions.*retry in/).waitFor();
  await limit.close();
  await writeFile(path.join(output, "results.json"), JSON.stringify({ results, jumpToLatest: "pass", rateLimit: "pass", recording: "workspace-flow.webm" }, null, 2));
} finally { await browser.close(); }
