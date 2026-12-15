import { BASE_PATH } from "../../paths";
import { type OidcClientSettings, User } from "oidc-client-ts";
import { getQueryParameter } from "../util/query.param.util";
import { configure } from "./wca.ts";
import type { AuthContextProps } from "react-oidc-context";

export const STORAGE_MODE_KEY = "_oidc_login_mode";
export const OIDC_MODE_STAGING = "staging";

export function isUsingStaging() {
    const normalizedPath = window.location.pathname.replace(/\/$/, "");

    // The normal use case is that staging login mode should only be communicated
    //   via query parameters. So we remove the local storage key by default.
    // Only the OAuth login, which gets redirected to a different path (not BASE_PATH)
    //   should communicate staging mode via local storage. This is because the OAuth login flow
    //   cannot persist query parameters across server boundaries and redirects.
    if (normalizedPath === BASE_PATH) {
        localStorage.removeItem(STORAGE_MODE_KEY);
    }

    return (
        localStorage[STORAGE_MODE_KEY] === OIDC_MODE_STAGING ||
        getQueryParameter(OIDC_MODE_STAGING) === "true"
    );
}

interface CustomAuthState {
    returnSearch?: string;
}

export function loginWithMode(authContext: AuthContextProps) {
    if (isUsingStaging()) {
        localStorage[STORAGE_MODE_KEY] = OIDC_MODE_STAGING;
    }

    return authContext.signinRedirect({
        state: {
            returnSearch: window.location.search,
        } satisfies CustomAuthState,
    });
}

export function gotoPreLoginPath(user?: User) {
    // This callback is invoked after OIDC has completed the internal login flow,
    //   so it is safe to remove our OIDC mode flag from local storage now.
    localStorage.removeItem(STORAGE_MODE_KEY);

    const customState = user?.state as CustomAuthState | undefined;
    const restoredSearch = customState?.returnSearch ?? "";

    window.history.replaceState(
        {},
        document.title,
        window.location.origin + BASE_PATH + restoredSearch,
    );
}

export const getWcaOrigin = () => {
    if (isUsingStaging()) {
        return "https://staging.worldcubeassociation.org";
    }

    return (
        import.meta.env.VITE_WCA_ORIGIN ||
        "https://www.worldcubeassociation.org"
    );
};

const getTnoodleAppId = () => {
    if (isUsingStaging()) {
        return "example-application-id-public";
    }

    return (
        import.meta.env.VITE_TNOODLE_APP_ID ||
        "6145bf3e65fbad4715b049dae2d72a64b8e9a794010abf518fa9364b05a5dd40"
    );
};

configure({ serverUrl: getWcaOrigin() });

// Members of the Software Team can configure this here: https://www.worldcubeassociation.org/oauth/applications/123.
const oidcConfig = {
    authority: getWcaOrigin(),
    client_id: getTnoodleAppId(),
    redirect_uri: window.location.origin + BASE_PATH + "/oauth/wca",
    scope: "openid profile public manage_competitions",
} satisfies OidcClientSettings;

export default oidcConfig;
