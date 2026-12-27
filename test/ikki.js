// The part of ikki that server.js uses, and a store whose logins work like the
// real ones: a code works once, and every refresh makes the token before it useless.
const fs = require("node:fs");
const path = require("node:path");

exports.load = function load(lang, answer) {
  const links = {}, data = {}, asked = [];
  let n = 0, used = false;
  const store = {
    over: false,
    token(body) {
      const ok = (body.get("grant_type") === "authorization_code" && body.get("code") === "g00dc0de" && !used)
        || (body.get("grant_type") === "refresh_token" && body.get("refresh_token") === `refresh${n}` && !store.over);
      if (!ok) return Response.json({ error: "invalid_grant" }, { status: 400 });
      used = true;
      n++;
      return Response.json({ access_token: `access${n}`, refresh_token: `refresh${n}` });
    },
    loggedIn: (headers) => (headers.get("authorization") ?? "").toLowerCase() === `bearer access${n}`,
  };
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "../plugin.json"), "utf8"));
  const fetch = async (address, options = {}) => {
    const url = new URL(address);
    if (!manifest.hosts.includes(url.host)) throw new Error(`${url.host} is not in hosts`);
    asked.push(address);
    return answer({ url, headers: new Headers(options.headers), body: options.body }, store);
  };
  const ikki = {
    lang,
    integration: (id, link) => { links[id] = link; },
    text: (s) => s.replace(/<[^>]*>/g, "").replaceAll("&amp;", "&"),
    async json(address, options) {
      const r = await fetch(address, options);
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    },
    data: {
      get: async (key) => (key in data ? JSON.parse(data[key]) : null),
      set: async (key, value) => { data[key] = JSON.stringify(value); },
    },
  };
  new Function("ikki", "fetch", fs.readFileSync(path.join(__dirname, "../server.js"), "utf8"))(ikki, fetch);
  const [{ id }] = manifest.integrations;
  let session;
  return {
    asked, store,
    session: () => session,
    login: async (code) => { session = await links[id].login({ settings: { code } }); },
    run: () => links[id].run({ settings: {}, session, keep: async (s) => { session = s; } }),
  };
};
