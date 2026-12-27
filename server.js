// The games somebody owns on GOG. GOG has no interface for this that is open to
// others, so this logs in the way GOG's own app does. The id and the secret are
// the app's, the same for everybody.
const AUTH = "https://auth.gog.com/token";
const SHOP = "https://embed.gog.com";
const APP = { client_id: "46899977096215655", client_secret: "9d85c43b1482497dbbce61f6e4aa173a433796eeae2ca8c5f6129f2dc4de46d9" };

const say = (en, ja) => (ikki.lang === "ja" ? ja : en);

// The code and the tokens go into the body: an address can end up in a log.
async function token(grant, expired) {
  const r = await fetch(AUTH, { method: "POST", body: new URLSearchParams({ ...APP, ...grant }) });
  if (r.status === 400 || r.status === 401) throw new Error(expired);
  if (!r.ok) throw Object.assign(new Error(`GOG: ${r.status}`), { status: r.status });
  return r.json();
}

ikki.integration("gog_library", {
  // "https://embed.gog.com/on_login_success?origin=client&code=…", or the code alone
  async login({ settings }) {
    const text = settings.code.trim();
    const code = /[?&]code=([^&#\s]+)/.exec(text)?.[1] ?? text;
    if (!/^[\w%.~-]+$/.test(code)) {
      throw new Error(say("There is no code in this address. Copy the address of the page that GOG opens after the login.",
        "この URL にはコードがありません。ログイン後に GOG が開くページの URL をコピーしてください。"));
    }
    const { refresh_token } = await token(
      { grant_type: "authorization_code", code: decodeURIComponent(code), redirect_uri: `${SHOP}/on_login_success?origin=client` },
      say("GOG does not accept the code. It works once and not for long: log in again.", "GOG がコードを受け付けません。コードは短時間・1回だけ有効です。ログインし直してください。"));
    return { refresh_token };
  },

  async run({ session, keep }) {
    const { access_token, refresh_token } = await token({ grant_type: "refresh_token", refresh_token: session.refresh_token },
      say("The login to GOG has ended. Delete the integration and create it again.", "GOG のログインが切れました。連携を削除して、作り直してください。"));
    await keep({ refresh_token });
    const games = [];
    for (let page = 1, pages = 1; page <= pages; page++) {
      // without a valid login GOG leads to a page for people
      const r = await fetch(`${SHOP}/account/getFilteredProducts?mediaType=1&page=${page}`, { headers: { authorization: `Bearer ${access_token}` }, redirect: "manual" });
      if (!r.ok) throw new Error(`GOG: ${r.status}`);
      const list = await r.json();
      if (!Array.isArray(list.products)) throw new Error(say("GOG gave no list of games.", "GOG からゲームの一覧が返りませんでした。"));
      pages = list.totalPages ?? 1;
      games.push(...list.products.filter((x) => x.isGame !== false));
    }
    return games.map((x) => ({
      lot: "video_game",
      title: ikki.text(x.title ?? "").replace(/[™®©]/g, "").trim(),
      store_ids: { gog: String(x.id) },
    }));
  },
});
