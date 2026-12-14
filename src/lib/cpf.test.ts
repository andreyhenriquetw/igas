import assert from "node:assert/strict";
import test from "node:test";
import { formatCpf, isValidCpf } from "./cpf";

test("formats CPF digits as they are entered", () => {
  assert.equal(formatCpf("529"), "529");
  assert.equal(formatCpf("529982"), "529.982");
  assert.equal(formatCpf("529982247"), "529.982.247");
  assert.equal(formatCpf("52998224725"), "529.982.247-25");
  assert.equal(formatCpf("529.982.247-25"), "529.982.247-25");
});

test("validates CPF check digits and accepts formatted or digit-only input", () => {
  assert.equal(isValidCpf("52998224725"), true);
  assert.equal(isValidCpf("529.982.247-25"), true);
  assert.equal(isValidCpf("52998224724"), false);
  assert.equal(isValidCpf("11111111111"), false);
  assert.equal(isValidCpf("123"), false);
});
