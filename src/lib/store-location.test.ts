import { describe, expect, it } from "vitest";
import { getStoreLocation } from "./store-location";

const address = (over: object = {}) => ({
  id: "a1",
  street: "Rua das Flores",
  number: "120",
  neighborhood: "Centro",
  city: "Curitiba",
  state: "PR",
  latitude: null,
  longitude: null,
  ...over,
});

describe("getStoreLocation", () => {
  it("monta o endereço e a rota no Google Maps pelo texto", () => {
    const location = getStoreLocation({ Address: [address()] });

    expect(location?.addressLine).toBe("Rua das Flores, 120, Centro, Curitiba, PR");
    expect(location?.directionsUrl).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=" +
        encodeURIComponent("Rua das Flores, 120, Centro, Curitiba, PR, Brasil"),
    );
  });

  it("ignora endereço apagado (soft delete)", () => {
    const location = getStoreLocation({
      Address: [address({ isActive: false, street: "Antiga" }), address({ id: "a2", street: "Nova" })],
    });

    expect(location?.addressLine).toContain("Nova");
  });

  it("sem endereço não devolve rota", () => {
    expect(getStoreLocation({ Address: [] })).toBeNull();
    expect(getStoreLocation(null)).toBeNull();
  });
});
