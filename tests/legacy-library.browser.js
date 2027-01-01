// Playwright MCP browser_run_code_unsafe. Pass a different fixture origin as the second argument.
async (page, origin = "http://127.0.0.1:3000") => {
  const entries = [
    { kind: "bands", slug: "basalt-veil", title: "Basalt Veil" },
    { kind: "releases", slug: "fault-lines", title: "Fault Lines" },
    { kind: "tracks", slug: "fault-line", title: "Fault Line" },
    { kind: "gigs", slug: "feedback-room", title: "Feedback Room", plan: "Going" },
    { kind: "merch", slug: "old-shirt", title: "Old shirt" }
  ];
  const storage = {
    "bandlords:library": JSON.stringify(entries),
    "bandlords:collections": JSON.stringify([{
      id: "old", name: "Favourites", items: entries.map(({ kind, slug }) => `${kind}:${slug}`)
    }])
  };
  const context = await page.context().browser().newContext({ viewport: { width: 360, height: 780 } });
  try {
    const library = await context.newPage();
    const merchRequests = [];
    library.on("request", request => {
      if (new URL(request.url()).pathname.split("/").includes("merch")) merchRequests.push(request.url());
    });
    await library.addInitScript(({ origin, storage }) => {
      if (location.origin === origin) {
        for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
      }
    }, { origin, storage });

    const response = await library.goto(origin + "/library");
    if (response.status() !== 200) throw new Error("Library returned " + response.status());
    await library.getByText(/Going · Scheduled · .*IST · Kochi/).waitFor({ timeout: 10000 });
    await library.getByRole("heading", { name: "Favourites" }).waitFor({ timeout: 10000 });
    const collection = library.getByRole("article").filter({ hasText: "Favourites" });
    const list = library.locator("main section[aria-labelledby^=saved-]");
    for (const section of [list, collection]) {
      for (const { kind, slug, title } of entries) {
        const row = section.getByRole("listitem").filter({ has: library.getByText(title, { exact: true }) });
        if (await row.count() !== 1) throw new Error(`Expected one saved row for ${title}`);
        const links = row.getByRole("link");
        if (kind === "merch") {
          if (await links.count()) throw new Error(`Merchandise link for ${title}`);
        } else if (await links.getAttribute("href") !== `/${kind}/${slug}`) {
          throw new Error(`Incorrect link for ${title}`);
        }
      }
    }
    if (merchRequests.length) throw new Error("Unexpected merchandise requests: " + merchRequests);
    const intact = await library.evaluate(storage =>
      Object.entries(storage).every(([key, value]) => localStorage.getItem(key) === value), storage);
    if (!intact) throw new Error("Hydration changed legacy storage");
    return "Legacy Library and collection rendered all five saves, with current gig details and intact storage.";
  } finally {
    await context.close();
  }
}
