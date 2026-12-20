import { createAuthApi, createSellerApi, createClient } from "@sanad/api-client";
import { sessionLost } from "@sanad/ui";

export const authApi = createAuthApi();
export const api = createSellerApi(createClient({ onUnauthorized: sessionLost }));
