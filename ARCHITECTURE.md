# Six Seconds: architecture

Builds one tailored CV per target position from a single master profile, and
explains every choice. Decisions and tasks live in beads (`bd list`).

## Layout (pnpm workspace)

```
packages/protocol/   zod schemas shared by everything; imports only zod
packages/core/       CV rules and ports; no framework, database or AI imports
packages/ai-claude/  reads CVs with the Claude API
packages/cv-import/  gets the text out of PDF and Word files
packages/jobs-adzuna/ finds jobs with the Adzuna API
packages/jobs-jooble/ finds jobs with the Jooble API, one key per country
packages/jobs-kariera/ finds jobs in Macedonia on kariera.mk
packages/jobs-theirstack/ finds jobs with the TheirStack API
packages/posting-link/ takes a job posting from the web page it is on
packages/cv-render/  makes the PDF and Word files from one CV document
packages/backend/    Convex: data and server functions
apps/web/            Next.js app in English and Macedonian
```

Imports point one way: `protocol` <- `core` <- adapters <- hosts. 

## Decisions

| Date | Topic | Decision |
|---|---|---|
| 2026-12-24 | Audience | The owner first, public later |
| 2026-12-24 | Countries | Macedonia and the UK first, then the main European hubs, then the US and the East |
| 2026-12-24 | Languages | App and CVs in English and Macedonian |
| 2026-12-24 | Separate settings | App language, CV language, target country, layout and writing style are independent |
| 2026-12-24 | Writing style | Google XYZ is a bullet style, not a layout; used only with a number the user confirmed |
| 2026-12-24 | Stack | Next.js, Convex, Tailwind, next-intl, zod, Claude API |
| 2026-12-24 | Sign-in | Emailed code, in the first version: Convex functions are callable by anyone with the URL |
| 2026-12-24 | Macedonian CV photo | Optional, off by default |
| 2026-12-24 | Auth library | `@convex-dev/auth` 0.0.100, not 2.x: version 2 has no emailed codes and its email text can't be changed. Versions before 0.0.100 have critical vulnerabilities. Everything reaches it through `convex/lib/functions.ts`, so it can be replaced |
| 2026-12-24 | Master profile | One row per job, degree, skill and so on. Each fact stores its sources with it (typed by the user, a CV passage, or an answer); editing imported text makes it "typed". Own schema rather than JSON Resume, which has no place for sources |
| 2026-12-24 | CV import | Claude copies word for word and never rewrites; code checks every text against the file and lists what it can't find; nothing is saved until the user accepts it. The file is deleted once read. A real name put in the wrong field can pass the check, so the user's review is part of the design |
| 2026-12-24 | AI cost | 10 imports per user and 200 overall per day. On a local backend, accounts at `example.com` get a scripted answer, so the browser tests never call the API |
| 2026-12-24 | AI model | `claude-opus-5-6`, which Anthropic requires 30-day data retention for; the privacy notice must say so before launch |
| 2026-12-25 | Jobs to apply for | A pasted posting or a bare title. Each requirement says whether the posting states it, it is assumed as usual for the job, or the user wrote it. 40 readings per user per day |
| 2026-12-25 | LinkedIn | No searching its job listings and no collecting them in bulk: its User Agreement (8.2) forbids it without consent, and its job APIs are for approved partners only. Changed 2026-12-29 (owner): the page of one job is opened when the user gives its link, see "Job from a link" |
| 2026-12-25 | Tailoring | Claude says which experience supports which requirement; rules in `core/plan-cv.ts` decide what to keep, shorten or drop and give the reason; Claude words it; code refuses new numbers and a separate Claude call looks for claims that go too far, which the user settles |
| 2026-12-25 | One CV per job | It works on a copy of the profile and job, says when they have changed, and never changes the profile. Decisions are worked out each time, so overruling one is usually instant and free |
| 2026-12-25 | Country rules | UK: 2 pages, no photo, birth date, marital status or nationality. Macedonia: 1 page, 2 after 10 years of work; photo and birth date optional. Sources and dates are in `core/country-rules.ts` |
| 2026-12-26 | Downloads | Made in the browser, so the CV goes nowhere else. One column of real text; tests read each file back like a hiring system would. Locked while a text may claim too much |
| 2026-12-26 | Layouts | Classic (work first) and Hybrid (skills first). A layout is one row in `core/cv-document.ts` |
| 2026-12-26 | Cost | About 4 to 5 US cents per tailored CV and 1 cent per job read, measured with a made-up profile |
| 2026-12-26 | Writing styles | Automatic, Google XYZ and CAR, per CV. XYZ is used only where the user gave a number, and the page says where there is none. Changing the style keeps lines the user wrote or confirmed |
| 2026-12-26 | Questions | Claude asks about lines without a number and never suggests one (digits it adds are refused). The answer is stored beside the line as a source, so a CV may use it |
| 2026-12-26 | No CV yet | People can write freely about themselves; the same check and review as for an uploaded CV applies |
| 2026-12-26 | Kinds of CV | Classic, Hybrid, Student, Technical (one page), Academic (complete, no limit) and Europass-style (own design). One row each in `core/cv-layouts.ts`; publications are a kind of entry |
| 2026-12-26 | Countries | 22, one row each in `core/country-rules.ts` with sources and the day they were read. Where official sources disagree, the newer or more cautious one is followed |
| 2026-12-26 | Photo, birth date, privacy line | Off for every CV until switched on, offered only where the country allows them, never sent to the AI. The browser shrinks the photo and drops its hidden data; it is stored in the database because file storage links work for anyone |
| 2026-12-26 | Local backend version | Pinned in `packages/backend/package.json`, so starting it needs no internet |
| 2026-12-26 | Deleting an account | The account and its sign-ins go first, so nothing can be added, then every table in `convex/lib/ownedTables.ts` is emptied in batches. A test fails if a table with an owner is missing there. A sign-in counts only while its account exists |
| 2026-12-26 | Taking data out | One JSON file with everything kept about the user, made in the browser |
| 2026-12-26 | Job search | Adzuna, up to five places at once. It covers 10 of our 22 countries (not Macedonia) and gives only the first lines of an ad, so the user pastes the full text. Results are never stored; estimated salaries are not shown |
| 2026-12-26 | Adzuna terms | Personal job search is allowed. Before going public: listings behind a sign-in need a commercial licence, or the search has to work without signing in. Every ad needs a visible Adzuna link. Also create a new key, since the first one was shared in a chat |
| 2026-12-27 | Look | The owner's design "Margin notes": the CV in the middle, reasons and checks beside it. Three columns from 1400px, CV plus tabs on a laptop, tabs at the bottom of a phone. Colours and text styles are named in `globals.css` |
| 2026-12-27 | Fonts | Source Sans 3 and Source Serif 4, served by the app itself, so no visitor is reported to a font service |
| 2026-12-27 | Make this stronger | An interview about one line: up to four questions, up to two that follow from the answers, then a new line to accept or edit. It may ask "you or someone else?" but never suggests an answer. A number nobody gave is refused. Answers stay beside the line as sources. 15 a day per user |
| 2026-12-28 | Hosting | Data in Convex project `cv-maker`, Europe (Ireland), which costs 30% more than the US beyond the free allowance. Web app on Vercel (hobby plan, so not for commercial use) at `cv-maker-xi-taupe.vercel.app` |
| 2026-12-28 | Deploying | By hand with `pnpm deploy:prod`, never on push: it refuses unless CI passed on the pushed commit and the deployment has its settings and no test secret. The web app is built on the owner's machine and only the build is uploaded |
| 2026-12-28 | Reading a job | Four kinds: must have, nice to have, what you would do (duties) and personal qualities. Duties are matched like an extra and reported when nothing shows them. Qualities are listed for the user and never matched, reported or given to the writer, because no CV can prove them |
| 2026-12-28 | About you | What people say about themselves in general is its own part of the profile, one sentence per statement, each with its source. It counts as evidence for a job, though work always counts as the better proof, and the summary is written from it. No CV prints it as it stands |
| 2026-12-28 | Context and tools | A job or project keeps who the employer or client is, or what the project is, and its tools, apart from what the user did. A kept entry shows one short line of context written from it; a line that may say more than the profile is shown for checking like any other line (since 2026-12-29), and one with a number of its own is left out. The user can take the line out, change it, or write one where there is none; there is no "use my words", because the profile's description is too long to print. Tools help matching and are not printed |
| 2026-12-28 | Links and language levels | Two contact links, named after the site where readers know it (LinkedIn, GitHub). A language level the CV gives in other words is never converted: the import review shows the words and the user picks the level |
| 2026-12-29 | Job from a link | The user may give a link instead of the posting's text. The backend opens that one page once, introducing itself as a browser (many job sites, LinkedIn among them, turn away anything else), sends nothing about the user, and takes the posting from what the page tells search engines about the job, or else from its main text. Only secure public addresses are opened, checked again at every redirect. On LinkedIn only the page of one job is opened, never a search or a profile, and the part of the link that says how the user found the job is dropped before the page is opened or the link is kept (owner's decision: users mostly bring LinkedIn links; nothing looks through LinkedIn on its own). A page that can't be read adds nothing: the user is told why and pastes the text under the link, which stays with the job. |
| 2026-12-29 | Applications | A job carries where its application stands (saved, applied, interview, offer, rejected, withdrawn), dated at each change, and keeps the day of applying. There is one CV per job, so no copy of the CV that was sent is kept. |
| 2026-12-29 | AI cost | Every AI call adds its tokens to a count per day, kind of call and model. The count holds no text and no account, so nothing in it is personal. Cost is estimated from list prices kept in `core/ai-cost.ts`, and shown only to the accounts in `UNLIMITED_EMAILS`. |
| 2026-12-29 | Spending cap | `AI_DAILY_BUDGET_USD` is the most one day (UTC) of AI calls may cost, estimated from the same counts and list prices as the usage page. Once reached, every function that starts AI work refuses with "not available right now" until the next day; work already started finishes. The owner's accounts are exempt, like from the other limits. Not set means no cap, so nothing changes until the owner sets an amount. Anthropic's own monthly limit in its console stays the hard stop. |
| 2026-12-29 | Cover letter | Written on request for a finished CV, from the experience that CV shows and the job, by one AI call, and compared with both by a second. What may say more than the profile, and every number found in neither, is not cut out but named; the letter can't be downloaded until the user has changed those words or said they are true. After that the text is the user's: their edits are not checked again. It is kept with the CV, exported and deleted with it, and made into PDF or Word in the browser. |
| 2026-12-29 | Limits | Sign-up stays open to anyone with an email address; the daily limits per account and for the whole app are what bound the cost. The addresses in `UNLIMITED_EMAILS` on the deployment are the owner's own accounts and pay neither. The job board's own limits still hold for everyone, and so do the limits on sign-in codes. |
| 2027-01-01 | Clients of one employer | A job may name the client it was for. Work for several clients is one job per client in the profile, so each has its own dates, description and achievements, and the rules keep or drop each on its own. A CV prints them as one employment: title, employer and the dates from the first to the last once, then each client under it; a job without a client in the same employment stands directly under the employer. Jobs belong together only when title, employer and place are the same, they follow one another among the jobs, and less than six months lie between them, so a return to an old employer or a gap stays visible. A client that is left out leaves no gap, because the employer's dates cover it. Import splits a job by client only when the CV gives every client its own period and its own lines; otherwise it stays one job with one joined line, as before (owner's decision: no guessing of periods) |
| 2027-01-01 | Company names | The names of employers and clients are printed exactly as the profile has them, in every language: three Macedonian CVs from one profile had spelled one employer three ways. The writer is told so and code ignores what it gives for them. Job titles, schools and towns are still written in the CV's language (owner's decision) |
| 2027-01-01 | Gaps and study | A job that matches nothing is left out only if other work that is shown covers its time. Study at the same time no longer counts: a reader would take those years for study alone. Such a job comes back as one line (owner's decision: work usually counts for more) |
| 2027-01-01 | The person's name | May change its alphabet and nothing else. Code compares what the writer gives with the profile's name, word by word by first sound; if it is not the name, the name, the line under it and the town are printed as the user wrote them. Found on a real run, where the name and the line under it had changed places |
| 2027-01-02 | Name and address | The app is called Six Seconds, after roughly how long a recruiter first looks at a CV, and lives at `sixseconds.dualityheart.com`, a subdomain of the owner's domain, which also sends the sign-in emails. The name stays in Latin letters in Macedonian. The repository, the packages and the Convex and Vercel projects keep the working name `cv-maker`; the first Vercel address keeps working |
| 2027-01-02 | Job search in every country | All 22 countries can be searched. Each one uses the services that cover it and have a key (`convex/lib/jobBoards.ts`): Adzuna in 10, Jooble with a key per country (100 searches a day each, none for Macedonia or Iceland), kariera.mk for Macedonia, TheirStack for Macedonia and Iceland only (350 free jobs a month). One that fails does not hide the others. Every place also links to EURES or a local site, and a job found there is added by its link |
| 2027-01-02 | kariera.mk | No API, so its public search page is read, at most four pages for a search. Its robots.txt allows that and its terms don't forbid it. They have not been asked; stop if they object |
| 2027-01-02 | Services left out | EURES offers apps no access to its jobs, so it is only linked. Careerjet refuses servers without a fixed address, which Convex has not, and wants the IP address of each user. Google Jobs (SerpApi) costs money |
| 2027-01-02 | How well a CV matches | A word (strong, good, partial, weak) and the counts behind it, from the matches the CV was planned with, by fixed rules (`core/job-fit.ts`) and no extra AI call. Must-haves count three times; a missing one rules out "strong". No percentage: it would look more exact than it is, and like a chance of being hired |
