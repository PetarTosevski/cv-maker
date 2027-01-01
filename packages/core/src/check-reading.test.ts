import { ImportProposal, type CvReading } from "@cv/protocol";
import { expect, it } from "vitest";
import {
  INVENTED,
  sampleCvText,
  sampleReading,
  ScriptedCvReader,
  SequentialIds,
} from "./fakes/index.ts";
import { checkReading, fromCv } from "./index.ts";
import { describeCvReaderContract } from "./testing/index.ts";

describeCvReaderContract("scripted", () => new ScriptedCvReader(sampleReading));

const check = (reading: Partial<CvReading>, text = sampleCvText) =>
  checkReading(
    { ...sampleReading, jobs: [], education: [], skills: [], languages: [], ...reading },
    text,
    fromCv("doc-1"),
    new SequentialIds(),
  );

const job = {
  title: "Marketing Specialist",
  employer: "Vardar Foods",
  client: "",
  location: "",
  start: "2021-03",
  end: "",
  current: true,
  context: [] as string[],
  tools: "",
  statements: [] as string[],
};

it("turns a reading into entries that each point to the CV", () => {
  const proposal = checkReading(sampleReading, sampleCvText, fromCv("doc-1"), new SequentialIds());
  expect(ImportProposal.safeParse(proposal).success).toBe(true);
  expect(proposal.entries).toHaveLength(8);
  expect(proposal.entries[0]).toMatchObject({
    details: { kind: "job", title: "Marketing Specialist", start: "2021-03", current: true },
    sources: [{ kind: "cv", documentId: "doc-1", passage: "Marketing Specialist, Vardar Foods" }],
  });
  expect(proposal.contact?.details).toMatchObject({ phone: "+389 70 000 001" });
});

it("leaves out an invented achievement and says so", () => {
  const proposal = checkReading(sampleReading, sampleCvText, fromCv("doc-1"), new SequentialIds());
  expect(proposal.leftOut).toEqual([INVENTED]);
  expect(JSON.stringify(proposal.entries)).not.toContain(INVENTED);
});

it("catches a changed number in a real sentence", () => {
  const statements = ["Ran the company's social media and grew followers from 2,000 to 95,000"];
  const { entries, leftOut } = check({ jobs: [{ ...job, statements }] });
  expect(entries[0]?.statements).toEqual([]);
  expect(leftOut).toEqual(statements);
});

it("finds a sentence the PDF broke across lines", () => {
  const statements = ["Ran the company's social media and grew followers from 2,000 to 9,500"];
  expect(check({ jobs: [{ ...job, statements }] }).entries[0]?.statements).toHaveLength(1);
});

it("drops a whole job with an invented employer, and an invented year or place", () => {
  const { entries, leftOut } = check({
    jobs: [
      { ...job, employer: "Initech", statements: ["Planned four product launches"] },
      { ...job, start: "1999-01", location: "Paris" },
    ],
  });
  expect(entries).toHaveLength(1);
  expect(entries[0]?.details).not.toHaveProperty("start");
  expect(entries[0]?.details).not.toHaveProperty("location");
  expect(leftOut).toEqual(
    expect.arrayContaining([
      "Initech",
      "Marketing Specialist, Initech",
      "Planned four product launches",
      "1999-01",
      "Paris",
    ]),
  );
});

it("does not raise a language level the CV never states", () => {
  const { entries, leftOut } = check(
    { languages: [{ name: "German", level: "C2", levelWords: "" }] },
    "Languages: German (good)",
  );
  expect(entries[0]?.details).toEqual({ kind: "language", name: "German" });
  expect(leftOut).toContain("C2");
});

it("passes on a level given in other words for the user to pick, without guessing one", () => {
  const languages = [
    { name: "German", level: "", levelWords: "good" },
    { name: "French", level: "", levelWords: "fluent" },
  ];
  const result = check({ languages }, "Languages: German (good), French");
  expect(result.entries.map(({ details }) => details)).toEqual([
    { kind: "language", name: "German" },
    { kind: "language", name: "French" },
  ]);
  expect(result.levelWords).toEqual([{ index: 0, words: "good" }]);
  expect(result.leftOut).toContain("fluent");
});

it("matches short names as whole words", () => {
  const text = "Skills: C++, Google Analytics";
  const names = check({ skills: ["C++", "C", "C#", "Go"] }, text).entries.map(
    ({ details }) => details.kind === "skill" && details.name,
  );
  expect(names).toEqual(["C++"]);
});

it("accepts a school without a degree and a job without an employer", () => {
  const text = "Finished catering school in 2015. Freelance translator since 2020.";
  const school = {
    qualification: "",
    institution: "catering school",
    location: "",
    start: "",
    end: "2015",
    current: false,
    statements: [],
  };
  const freelance = { ...job, title: "Freelance translator", employer: "", start: "2020" };
  const { entries, leftOut } = check({ jobs: [freelance], education: [school] }, text);
  expect(entries.map(({ details }) => details)).toEqual([
    { kind: "job", title: "Freelance translator", start: "2020", current: true },
    { kind: "education", qualification: "catering school", end: "2015" },
  ]);
  // Only the contact details of the sample, which this text doesn't have.
  expect(leftOut).not.toContain("catering school");
});

it("keeps what the employer is and the tools apart from what the person did", () => {
  const text = `Marketing Specialist, Vardar Foods
Client: a family company that makes ajvar.
Second client: a tea importer.
- Planned four product launches
Tools: Canva, Google Analytics`;
  const described = {
    ...job,
    context: [
      "Client: a family company that makes ajvar.",
      "A world leader",
      "Second client: a tea importer.",
    ],
    tools: "Canva, Google Analytics",
    statements: ["Planned four product launches"],
  };
  const { entries, leftOut } = check({ jobs: [described] }, text);
  expect(entries[0]?.details).toMatchObject({
    context: "Client: a family company that makes ajvar.\nSecond client: a tea importer.",
    tools: "Canva, Google Analytics",
  });
  expect(entries[0]?.statements.map((s) => s.text)).toEqual(["Planned four product launches"]);
  expect(leftOut).toContain("A world leader");
});

it("keeps what the person says about themselves, sentence by sentence", () => {
  const text = "Profile\nMarketer who likes numbers. Comfortable with change.\nExperience";
  const about = ["Marketer who likes numbers.", "A natural leader.", "Comfortable with change."];
  const { entries, leftOut } = check({ about }, text);
  expect(entries[0]?.details).toEqual({ kind: "about" });
  expect(entries[0]?.statements.map((s) => s.text)).toEqual([
    "Marketer who likes numbers.",
    "Comfortable with change.",
  ]);
  expect(leftOut).toContain("A natural leader.");
});

it("takes a job split by client as one job for each, and no client the CV doesn't name", () => {
  const text = `Tester, Acme
Nova Bank, 2021 - 2022
- Tested payments
Shopko, 2022 - 2023
- Automated the checkout tests`;
  const tester = { ...job, title: "Tester", employer: "Acme", current: false };
  const forClient = (client: string, start: string, end: string, line: string) => ({
    ...tester,
    client,
    start,
    end,
    statements: [line],
  });
  const { entries, leftOut } = check(
    {
      jobs: [
        forClient("Nova Bank", "2021", "2022", "Tested payments"),
        forClient("Shopko", "2022", "2023", "Automated the checkout tests"),
        forClient("Big Telecom", "2023", "2023", "Tested payments"),
      ],
    },
    text,
  );
  expect(entries.map(({ details }) => details)).toEqual([
    {
      kind: "job",
      title: "Tester",
      employer: "Acme",
      client: "Nova Bank",
      start: "2021",
      end: "2022",
    },
    {
      kind: "job",
      title: "Tester",
      employer: "Acme",
      client: "Shopko",
      start: "2022",
      end: "2023",
    },
  ]);
  expect(leftOut).toContain("Tester, Acme, Big Telecom");
});
