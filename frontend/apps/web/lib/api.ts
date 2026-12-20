import { createAuthApi, createBuyerApi, createClient } from "@sanad/api-client";
import { sessionLost } from "@sanad/ui";

export const authApi = createAuthApi();
export const api = createBuyerApi(createClient({ onUnauthorized: sessionLost }));
