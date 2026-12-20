import { test } from "node:test";
import assert from "node:assert/strict";
import { bankInitials, bankLogo } from "./banks";

const slug = (n: string) => bankLogo(n)?.replace("/banks/", "").replace(".png", "") ?? null;

test("common names and short forms", () => {
  assert.equal(slug("HDFC Bank"), "hdfc");
  assert.equal(slug("hdfc"), "hdfc");
  assert.equal(slug("SBI"), "sbi");
  assert.equal(slug("ICICI Bank Ltd."), "icici");
  assert.equal(slug("Axis"), "axis");
  assert.equal(slug("BoB"), "bob");
  assert.equal(slug("Bajaj Finserv"), "bajaj");
  assert.equal(slug("Yes Bank"), "yes");
  assert.equal(slug("IndusInd"), "indusind");
});

test("names that contain other names pick the right bank", () => {
  assert.equal(slug("State Bank of India"), "sbi");
  assert.equal(slug("Bank of India"), "boi");
  assert.equal(slug("Central Bank of India"), "central");
  assert.equal(slug("Union Bank of India"), "union");
  assert.equal(slug("Indian Overseas Bank"), "iob");
  assert.equal(slug("Indian Bank"), "indian");
  assert.equal(slug("South Indian Bank"), null);
  assert.equal(slug("Kotak Mahindra Bank"), "kotak");
  assert.equal(slug("Mahindra Finance"), "mahindra");
  assert.equal(slug("Punjab & Sind Bank"), "psb");
  assert.equal(slug("Punjab National Bank"), "pnb");
  assert.equal(slug("Bank of Maharashtra"), "bom");
});

test("unknown lenders fall back to initials", () => {
  assert.equal(slug("Karur Vysya Bank"), null);
  assert.equal(slug(""), null);
  assert.equal(bankInitials("Karur Vysya Bank"), "KV");
  assert.equal(bankInitials("AU Small Finance Bank"), "AS");
  assert.equal(bankInitials("Bank"), "B");
});
