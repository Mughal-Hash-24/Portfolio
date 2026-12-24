export type AskCategory = {
  key: "projects" | "experience" | "skills" | "honors";
  label: string;
  count: number;
  prompt: string;
};

export type AskFaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type AskStation = {
  key: string;
  label: string;
  prompt: string;
  question: string;
  answer: string;
};
