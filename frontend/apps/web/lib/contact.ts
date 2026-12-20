import { createStore } from "@sanad/ui";

export interface Contact {
  name: string;
  phone: string;
  address: string;
}

const isContact = (v: unknown): v is Contact | null =>
  !!v && ["name", "phone", "address"].every((k) => typeof (v as Record<string, unknown>)[k] === "string");

/** Keyingi buyurtmada qayta yozmaslik uchun qurilmada saqlanadi. `null` - hali yozilmagan. */
export const contactStore = createStore<Contact | null>("sanad-contact", null, isContact);
