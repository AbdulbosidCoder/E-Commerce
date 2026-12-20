import { fireEvent, render, screen } from "@testing-library/react";

import { type AuthApi, AuthGate, formatPhone, phoneDigits, setUser } from "./auth";

const USER = { id: 1, phone: "+998901112233", first_name: "Ali", last_name: "Valiyev", is_seller: false };
const fail = (status: number, code: string) => Promise.reject(Object.assign(new Error(code), { status, code }));

function makeApi(over: Partial<AuthApi> = {}): AuthApi {
  return {
    me: vi.fn(() => fail(401, "ACCOUNTS.NOT_AUTHENTICATED")),
    login: vi.fn(async () => USER),
    register: vi.fn(async () => USER),
    telegram: vi.fn(() => fail(404, "ACCOUNTS.TELEGRAM_NOT_LINKED")),
    logout: vi.fn(async () => null),
    ...over,
  };
}

const open = (api: AuthApi, seller = false) =>
  render(
    <AuthGate api={api} seller={seller}>
      <p>ILOVA</p>
    </AuthGate>,
  );

async function signIn() {
  fireEvent.change(await screen.findByLabelText("Telefon raqam"), { target: { value: "90 111 22 33" } });
  fireEvent.change(screen.getByLabelText("Parol"), { target: { value: "uzun-parol-77" } });
  fireEvent.click(screen.getByRole("button", { name: "Kirish" }));
}

describe("kirish", () => {
  beforeEach(() => {
    window.matchMedia = (() => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia;
    sessionStorage.clear();
    window.location.hash = "";
    setUser(undefined);
  });

  it("raqamni har qanday ko'rinishda tushunadi", () => {
    expect(["+998 90 111-22-33", "998901112233", "90 111 22 33", "9011122334"].map(phoneDigits)).toEqual(
      Array(4).fill("901112233"),
    );
    // 99 8xx xx xx - haqiqiy raqam, davlat kodi emas.
    expect(phoneDigits("998123456")).toBe("998123456");
    expect(formatPhone("+998901112233")).toBe("90 111 22 33");
  });

  it("oldin kirgan odam ilovani darhol ko'radi", async () => {
    open(makeApi({ me: vi.fn(async () => USER) }));
    expect(await screen.findByText("ILOVA")).toBeTruthy();
  });

  it("eski odam parol bilan kiradi, ism so'ralmaydi", async () => {
    const api = makeApi();
    open(api);
    await signIn();
    expect(await screen.findByText("ILOVA")).toBeTruthy();
    expect(api.login).toHaveBeenCalledWith({ phone: "+998901112233", password: "uzun-parol-77", init_data: "" });
    expect(api.register).not.toHaveBeenCalled();
  });

  it("yangi odamdan ism va familiya so'raladi", async () => {
    const api = makeApi({ login: vi.fn(() => fail(404, "ACCOUNTS.NEW_USER")) });
    open(api);
    await signIn();
    fireEvent.change(await screen.findByLabelText("Ism"), { target: { value: " Ali " } });
    fireEvent.click(screen.getByRole("button", { name: "Ro‘yxatdan o‘tish" }));
    expect(api.register).not.toHaveBeenCalled(); // familiya bo'sh
    fireEvent.change(screen.getByLabelText("Familiya"), { target: { value: "Valiyev" } });
    const repeat = screen.getByLabelText("Parolni takrorlang");
    fireEvent.change(repeat, { target: { value: "boshqa-parol-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Ro‘yxatdan o‘tish" }));
    expect(api.register).not.toHaveBeenCalled(); // parollar har xil
    expect(screen.getByText(/^Parollar bir xil emas/)).toBeTruthy();
    fireEvent.change(repeat, { target: { value: "uzun-parol-77" } });
    fireEvent.click(screen.getByRole("button", { name: "Ro‘yxatdan o‘tish" }));
    expect(await screen.findByText("ILOVA")).toBeTruthy();
    expect(api.register).toHaveBeenCalledWith(
      expect.objectContaining({ phone: "+998901112233", first_name: "Ali", last_name: "Valiyev" }),
    );
  });

  it("chala raqam va qisqa parol serverga ketmaydi", async () => {
    const api = makeApi();
    open(api);
    fireEvent.click(await screen.findByRole("button", { name: "Kirish" }));
    expect(screen.getByText("Parol kamida 8 belgi bo‘ladi")).toBeTruthy();
    expect(api.login).not.toHaveBeenCalled();
  });

  it("sotuvchi panelida ro'yxatdan o'tib bo'lmaydi", async () => {
    open(makeApi({ login: vi.fn(() => fail(404, "ACCOUNTS.NEW_USER")) }), true);
    await signIn();
    expect((await screen.findByRole("alert")).textContent).toBe("Bu raqam bilan sotuvchi topilmadi");
    expect(screen.queryByLabelText("Ism")).toBeNull();
  });

  it("oddiy xaridor sotuvchi panelini ko'rmaydi", async () => {
    open(makeApi({ me: vi.fn(async () => USER) }), true);
    expect(await screen.findByText("Bu akkaunt sotuvchi emas")).toBeTruthy();
    expect(screen.queryByText("ILOVA")).toBeNull();
  });

  it("Telegram ichida parolsiz kiradi", async () => {
    window.location.hash = `tgWebAppData=${encodeURIComponent("user=%7B%7D&hash=abc")}&tgWebAppVersion=8.0`;
    const api = makeApi({ telegram: vi.fn(async () => USER) });
    open(api);
    expect(await screen.findByText("ILOVA")).toBeTruthy();
    expect(api.telegram).toHaveBeenCalledWith("user=%7B%7D&hash=abc");
  });

  it("server javob bermasa, qayta urinish tugmasi chiqadi", async () => {
    const me = vi.fn().mockImplementationOnce(() => fail(0, "NETWORK_ERROR")).mockResolvedValue(USER);
    open(makeApi({ me }));
    fireEvent.click(await screen.findByRole("button", { name: "Qayta urinish" }));
    expect(await screen.findByText("ILOVA")).toBeTruthy();
  });
});
