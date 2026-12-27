const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./ikki.js");

const pages = {
  1: { totalPages: 2, products: [{ id: 1207658924, title: "Tom &amp; Jerry™", isGame: true }, { id: 2, title: "A Movie", isGame: false }] },
  2: { totalPages: 2, products: [{ id: 3, title: "Second Page", isGame: true }] },
};

const gog = (lang = "en") => load(lang, ({ url, headers, body }, store) => {
  if (url.href === "https://auth.gog.com/token") return store.token(body);
  if (url.pathname !== "/account/getFilteredProducts") return new Response("", { status: 404 });
  if (!store.loggedIn(headers)) return new Response("", { status: 302 });
  return Response.json(pages[url.searchParams.get("page")]);
});

test("the games somebody owns, on all pages", async () => {
  const p = gog();
  await p.login("https://embed.gog.com/on_login_success?origin=client&code=g00dc0de");
  assert.deepEqual(p.session(), { refresh_token: "refresh1" });
  const want = [
    { lot: "video_game", title: "Tom & Jerry", store_ids: { gog: "1207658924" } },
    { lot: "video_game", title: "Second Page", store_ids: { gog: "3" } },
  ];
  assert.deepEqual(await p.run(), want);
  assert.deepEqual(await p.run(), want);
  assert.deepEqual(p.session(), { refresh_token: "refresh3" });
  assert.ok(!p.asked.some((x) => /g00dc0de|refresh\d|access\d/.test(x)), "a secret is in an address");
});

test("the code alone works too", async () => {
  const p = gog();
  await p.login(" g00dc0de ");
  assert.equal((await p.run()).length, 2);
});

test("what goes wrong is explained", async () => {
  await assert.rejects(gog().login("https://example.com/nothing here"), /no code/);
  await assert.rejects(gog().login("wr0ng"), /log in again/);
  await assert.rejects(gog("ja").login("wr0ng"), /ログインし直して/);
  const p = gog();
  await p.login("g00dc0de");
  p.store.over = true;
  await assert.rejects(p.run(), /has ended/);
});
