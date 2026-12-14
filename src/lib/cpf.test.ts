import assert from "node:assert/strict";
import test from "node:test";
import { isValidCpf } from "./cpf";

test("validates CPF check digits and accepts formatted or digit-only input", () => {
  assert.equal(isValidCpf("52998224725"), true);
  assert.equal(isValidCpf("529.982.247-25"), true);
  assert.equal(isValidCpf("52998224724"), false);
  assert.equal(isValidCpf("11111111111"), false);
  assert.equal(isValidCpf("123"), false);
});
