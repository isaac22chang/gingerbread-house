import test from "node:test";
import assert from "node:assert/strict";
import { total } from "../src/cart.js";

test("adds up price times quantity", () => {
  assert.equal(total([{ price: 5, qty: 2 }, { price: 3 }]), 13);
});

test("an empty cart costs nothing", () => {
  assert.equal(total([]), 0);
});
