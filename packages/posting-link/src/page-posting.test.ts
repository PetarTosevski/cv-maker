import { expect, it } from "vitest";
import { postingOnPage } from "./page-posting.ts";

const page = (body: string, head = "") =>
  `<!doctype html><html><head><title>Jobs</title>${head}</head><body>${body}</body></html>`;

it("takes the main part of a page and leaves menus, scripts and forms out", () => {
  const text = postingOnPage(
    page(`<nav><a href="/">Home</a></nav>
      <main><h1>Pastry chef</h1><p>Lipa Bakery &amp; Caf&eacute;</p>
      <ul><li>3 years in a   bakery</li><li>Early starts</li></ul>
      <form><label>Email <input name="email"></label></form>
      <script>track("view")</script></main>
      <footer>Cookies</footer>`),
  );
  expect(text).toBe("Pastry chef\nLipa Bakery & Café\n3 years in a bakery\nEarly starts");
});

it("reads the whole page when it marks no main part", () => {
  expect(postingOnPage(page("<div><h1>Driver</h1><p>Clean licence</p></div>"))).toBe(
    "Driver\nClean licence",
  );
});

it("prefers what the page tells search engines about the job", () => {
  const job = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: "Careers" },
      {
        "@type": ["JobPosting"],
        title: "Deployment lead",
        hiringOrganization: { "@type": "Organization", name: "Lipa Systems" },
        description:
          "&lt;p&gt;You will lead rollouts.&lt;/p&gt;&lt;ul&gt;&lt;li&gt;SQL&lt;/li&gt;&lt;/ul&gt;",
      },
    ],
  };
  const head = `<script type="application/ld+json">${JSON.stringify(job)}</script>`;
  expect(postingOnPage(page('<div id="app"></div>', head))).toBe(
    "Deployment lead\nLipa Systems\n\nYou will lead rollouts.\nSQL",
  );
});

it("reads a description that is plain HTML, and survives broken data", () => {
  const job = { "@type": "JobPosting", title: "Cook", description: "<p>Cook lunch.</p>" };
  const head = `<script type="application/ld+json">{ broken</script>
    <script type="application/ld+json">${JSON.stringify([job])}</script>`;
  expect(postingOnPage(page("<main><p>Loading</p></main>", head))).toBe("Cook\n\nCook lunch.");
});

it("finds nothing on a page that only a browser can fill in", () => {
  expect(postingOnPage(page('<div id="root"></div><script>start()</script>'))).toBe("");
});

it("takes only the job a LinkedIn page is about, not the jobs listed under it", () => {
  const text = postingOnPage(
    page(`<main><section class="top-card-layout">
        <h1 class="top-card-layout__title topcard__title">Cook</h1>
        <a class="topcard__org-name-link">Bistro</a>
        <span class="topcard__flavor topcard__flavor--bullet">Skopje</span>
        <button>Apply</button></section>
      <div class="description__text description__text--rich"><section class="show-more-less-html">
        <div><strong>Lunch service</strong><ul><li>Two years in a kitchen</li></ul></div>
        <button>Show more</button><button>Show less</button></section></div>
      <ul class="description__job-criteria-list"><li><h3>Employment type</h3><span>Full-time</span></li></ul>
      <section><h2>Similar jobs</h2><ul><li><a>Waiter</a> Other Bistro</li></ul></section></main>`),
  );
  expect(text).toBe(
    "Cook\nBistro\nSkopje\n\nLunch service\nTwo years in a kitchen\n\nEmployment type\nFull-time",
  );
});
