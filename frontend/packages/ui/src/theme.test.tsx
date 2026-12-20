import { fireEvent, render, screen } from "@testing-library/react";

import { ThemeToggle } from "./components/ThemeToggle";
import { SettingsScreen } from "./settings";

const phone = (dark: boolean) => {
  window.matchMedia = (() => ({
    matches: dark,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
};

describe("mavzu", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it.each([
    [false, ["dark", "light", "dark"]],
    [true, ["light", "dark", "light"]],
  ])("har bosishda ekran o'zgaradi (telefon qorong'i: %s)", async (dark, expected) => {
    phone(dark);
    render(<ThemeToggle locale="uz" />);
    for (const theme of expected) {
      fireEvent.click(screen.getByRole("button"));
      expect(document.documentElement.dataset.theme).toBe(theme);
      await screen.findByRole("button", { name: theme === "dark" ? "Mavzu: Qora-yashil" : "Mavzu: Yashil-oq" });
    }
    expect(localStorage.getItem("sanad-theme")).toBe(expected.at(-1));
  });

  it("sozlamalarda tanlangan mavzu belgilanadi", async () => {
    phone(false);
    render(<SettingsScreen onBack={() => {}} />);
    const black = screen.getByRole("button", { name: "Qora-yashil" });
    expect(black.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(black);
    await vi.waitFor(() => expect(black.getAttribute("aria-pressed")).toBe("true"));
  });
});
