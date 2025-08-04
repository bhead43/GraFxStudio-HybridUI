import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import * as fs from 'fs';
import { setSessionCookie, getSessionCookie, deleteSessionCookie } from './utils.js';
import { initDB } from './database.js';

const db = initDB();
const app = new Hono();

app.get("/", async (context) => {
    const sessionCookie = getSessionCookie(context);
    if (sessionCookie == "unauth") {
        const loginPage = await fs.promises.readFile("public/auth.html", "utf8");
        return context.html(loginPage);
    } else {
        const editorPage = await fs.promises.readFile("public/editor.html", "utf8");
        return context.html(editorPage);
    }
})

app.get("/public/js/studioUI.js", async (context) => {
    const js = await fs.promises.readFile("public/js/studioUI.js", "utf8");
    return context.text(js);
});


app.post("/auth", async (context) => {
    const body = await context.req.json();
    return setSessionCookie(context, body.environmentURL, body.token, body.documentID, body.outputSettingsID);
});

app.delete("/logout", async (context) => {
    return deleteSessionCookie(context);
});

// connector endpoints
// Get state information
app.get("/states/:state", async (context) => {
    const state = context.req.param('state').replace(' ', '-').toLowerCase();
    context.header("Access-Control-Allow-Origin", "*");
    return context.json(db.getState(state));
})

// Get provider information
app.get("/providers/:provider", async (context) => {
    const provider = context.req.param('provider').replace(' ', '-').toLowerCase();
    // read provider, will return list of plans of that provider
    context.header("Access-Control-Allow-Origin", "*");
    return context.json(db.getProvider(provider));
});

// Get plan information
app.get("/plans/:plan", async (context) => {
    const plan = context.req.param('plan');
    // return plan details, will map as metadata in a connector
    context.header("Access-Control-Allow-Origin", "*");
    return context.json(db.getPlan(plan));
});

// Get state image
app.get("/states/:state/img", async (context) => {
    const state = context.req.param('state').replace(' ', '-').toLowerCase();
    const img = await fs.promises.readFile(`stateImages/${state}.png`);
    context.header("Access-Control-Allow-Origin", "*");
    context.header("Cache-Control", "no-cache");
    context.header("Accept-Ranges", "bytes");
    return context.body(img, 201, {
        'Content-Type': "image/png"
    });
});

// Get plan image (same icon for all browsing)
//  -This should behave the same as the /states/:state/img endpoint above, at time of testing I think an older implementation of this endpoint is cached studio side so the endpoint returns JSON instead of an image
app.get("/plans/img", async (context) => {
    const img = await fs.promises.readFile("plans/default.jpg");
    context.header("Access-Control-Allow-Origin", "*");
    context.header("Cache-Control", "no-cache");
    context.header("Accept-Ranges", "bytes");
    return context.body(img, 201, {
        'Content-Type': "image/jpeg"
    });
})

serve(app);