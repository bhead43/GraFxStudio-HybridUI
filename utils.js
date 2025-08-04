import { setCookie, getCookie, deleteCookie } from "hono/cookie";

export function setSessionCookie(context, environmentURL, token, documentID, outputSettingsID) {
    const cookie = {
        "env_url": environmentURL,
        "token": token,
        "doc_id": documentID,
        "output_settings_id": outputSettingsID
    }

    const options = {
        secure: false,
        maxAge: 720,
        httpOnly: false,
        path: "/"
    };

    setCookie(context, "session", JSON.stringify(cookie), options);

    return context.json({ success: true }, 200);
}

export function getSessionCookie(context) {
    const sessionCookie = getCookie(context, "session");
    if (!sessionCookie) {
        return "unauth";
    }

    // later -- put a check here for any empty values in the cookie

    return JSON.parse(sessionCookie);
}

export function deleteSessionCookie(context) {
    deleteCookie(context, 'session');

    return context.json({ success: true }, 200);
}