import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("home page", () => {
  it("presents the PETORA pet-care ecosystem in Indonesian", () => {
    const html = renderToStaticMarkup(<Home />);

    expect(html).toContain("PETORA INDONESIA");
    expect(html).toContain("Semua kebutuhan");
    expect(html).toContain("Petshop dan operasional");
  });
});
