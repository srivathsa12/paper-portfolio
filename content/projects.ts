// One entry = one sheet on the stack.
// To add a project, copy one block, change the words, and save.
// Newest projects go first.

export type Fold = "plane" | "boat" | "box" | "crane" | "cup" | "fan";

export type Project = {
  slug: string; // used in the page address: /work/<slug>
  title: string;
  year: string;
  kind: string; // one or two words, shown as a label
  color: string; // its stationery colour: highlight, tape and hover wash
  fold: Fold; // the shape this sheet folds into
  short: string; // a few words, shown on the sheet in the Work list
  summary: string; // one sentence, shown on the project page
  details: string[]; // short points for the project page
  tools: string[];
  live?: string;
  repo?: string;
};

export const projects: Project[] = [
  {
    slug: "llm-playground",
    color: "#ffd84a",
    title: "LLM Playground",
    year: "2026",
    kind: "Teaching tool",
    fold: "plane",
    short: "Real, streaming LLM calls in one HTML file, built to teach first-years.",
    summary:
      "A single-file clone of the Groq console playground that makes real, streaming LLM calls from the browser, built as teaching material for first-year engineering students.",
    details: [
      "Shows whether a prompt is zero-shot, one-shot or few-shot, and which techniques it uses.",
      "Displays the exact JSON request sent, and why the reply stopped.",
      "Streams a reasoning model's thinking live, with its token budget.",
      "Live readouts for time to first token and tokens per second.",
      "View code turns any request into a ready-to-run curl command and Python script.",
    ],
    tools: ["HTML", "CSS", "JavaScript", "Groq API", "Vercel"],
    repo: "https://github.com/srivathsa12/llm-playground",
  },
  {
    slug: "llm-pipeline-explorer",
    color: "#9ed0ff",
    title: "LLM Pipeline Explorer",
    year: "2026",
    kind: "Teaching tool",
    fold: "boat",
    short: "See how a language model turns words into numbers, step by step.",
    summary:
      "A one-page teaching tool that shows, step by step, how a language model turns text into numbers.",
    details: [
      "Builds a vocabulary from your own sentences and tokenizes text into coloured chips.",
      "Places sentences in 3D, by spelling or by meaning.",
      "Meaning mode runs a real embedding model (all-MiniLM-L6-v2) right in the browser.",
      "PCA written in plain JavaScript shrinks the numbers down to x, y and z.",
      "One file, no build step, no backend and no API keys.",
    ],
    tools: ["JavaScript", "transformers.js", "Plotly.js", "GitHub Pages"],
    repo: "https://github.com/srivathsa12/llm-pipeline-explorer",
  },
  {
    slug: "bounce-back",
    color: "#ff6a3d",
    title: "Bounce Back",
    year: "2026",
    kind: "Game jam",
    fold: "cup",
    short: "A jumper where falling is the mechanic. Made in one weekend.",
    summary:
      "A vertical jumper where falling is the mechanic, not the end. My entry for the Hack Club Haven game jam in Bengaluru, theme \"Bounce Back!\".",
    details: [
      "Made in one weekend for Hack Club's Haven game jam.",
      "Built with Godot 4 and GDScript.",
      "All gameplay lives in one script, with no scene sprawl.",
      "Runs on web and desktop.",
    ],
    tools: ["Godot 4", "GDScript"],
    repo: "https://github.com/srivathsa12/bounce-back",
  },
  {
    slug: "particle-portfolio",
    color: "#ff9cc0",
    title: "Particle portfolio",
    year: "2026",
    kind: "Web experiment",
    fold: "fan",
    short: "A portrait of 14,600 particles that move out of your cursor's way.",
    summary:
      "My first portfolio: a portrait made of about 14,600 WebGL particles that part around your cursor, with a learning section that works as a terminal.",
    details: [
      "The portrait is drawn from about 14,600 particles in Three.js.",
      "The particles move out of the way of your cursor.",
      "The Learning section is a working terminal.",
      "One index.html, no build step, deployed on GitHub Pages.",
    ],
    tools: ["Three.js", "JavaScript", "CSS 3D", "GitHub Pages"],
    live: "https://srivathsa12.github.io/my-portfolio/",
    repo: "https://github.com/srivathsa12/my-portfolio",
  },
  {
    slug: "pocket",
    color: "#8fe3c1",
    title: "Pocket",
    year: "2026",
    kind: "Web app",
    fold: "box",
    short: "Log what you spend, set a budget, see what's left.",
    summary:
      "A student expense tracker: log what you spend, set a monthly budget, and see how much is left.",
    details: [
      "Add expenses and set a monthly budget.",
      "Groups spending by month.",
      "Saves everything in the browser, so it works without an account.",
    ],
    tools: ["HTML", "CSS", "JavaScript", "localStorage"],
    repo: "https://github.com/srivathsa12/expense_tracker",
  },
  {
    slug: "digital-detective",
    color: "#c9b6ff",
    title: "The Digital Detective",
    year: "2026",
    kind: "Learning log",
    fold: "crane",
    short: "Nine missions into how a computer really works.",
    summary:
      "Nine missions exploring how a computer really works, from binary to the terminal to networking, each documented and committed on its own.",
    details: [
      "Computer basics, the terminal, the operating system and programs.",
      "Numbers and data: how computers store everything as 0s and 1s.",
      "Git and GitHub, then networking, then a final report.",
      "Every mission has its own folder, README and commit.",
    ],
    tools: ["Terminal", "Git", "GitHub", "Markdown"],
    repo: "https://github.com/srivathsa12/digital-detective-8490",
  },
];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

// Each project has a screenshot at public/work/<slug>.webp (1440 x 900).
// It is painted in under the pen drawing when you point at a sheet.
export function shotOf(slug: string) {
  return `/work/${slug}.webp`;
}
