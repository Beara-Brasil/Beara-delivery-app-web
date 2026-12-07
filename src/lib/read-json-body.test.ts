import { describe, expect, it } from "vitest";
import { readJsonBody } from "./read-json-body";

const post = (body: string, contentType?: string) =>
  new Request("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: contentType ? { "Content-Type": contentType } : {},
    body,
  });

describe("readJsonBody (LDMF-554)", () => {
  it("devolve o objeto quando o corpo é JSON", async () => {
    const result = await readJsonBody(
      post('{"email":"a@b.com"}', "application/json"),
    );
    expect(result).toEqual({ ok: true, body: { email: "a@b.com" } });
  });

  it("aceita application/json com charset", async () => {
    const result = await readJsonBody(
      post('{"a":1}', "application/json; charset=utf-8"),
    );
    expect(result.ok).toBe(true);
  });

  // Formulário de outro site só manda text/plain, form-urlencoded ou multipart
  // sem pedir permissão ao navegador: é o caminho do login CSRF.
  it.each([
    ["text/plain", "text/plain"],
    ["form-urlencoded", "application/x-www-form-urlencoded"],
    ["multipart", "multipart/form-data; boundary=x"],
    ["sem Content-Type", undefined],
  ])("recusa %s com 415", async (_caso, type) => {
    const result = await readJsonBody(
      post('{"email":"atacante@x","password":"p","x":"=1"}', type),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(415);
      expect(result.response.headers.get("cache-control")).toBe("no-store");
    }
  });

  it.each([
    ["JSON quebrado", "{nao-e-json"],
    ["array", "[1,2]"],
    ["null", "null"],
    ["texto JSON", '"oi"'],
  ])("responde 400 para %s", async (_caso, body) => {
    const result = await readJsonBody(post(body, "application/json"));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(400);
  });
});
