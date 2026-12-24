import type { Metadata } from "next";
import { AskBoot } from "@/components/ask/ask-boot";
import { AskConsole } from "@/components/ask/ask-console";
import { AskFooter } from "@/components/ask/ask-footer";
import { AskHero } from "@/components/ask/ask-hero";
import { AskManual } from "@/components/ask/ask-manual";
import { AskMotion } from "@/components/ask/ask-motion";
import { AskShortcut } from "@/components/ask/ask-shortcut";
import { ScanStage } from "@/components/ask/scan-stage";
import type { AskCategory, AskFaqItem, AskStation } from "@/components/ask/types";
import styles from "@/components/ask/ask.module.css";
import { askExperience, askFaqs, askHonors, askProjects, askSkillGroups } from "@/content/ask";
import { chapterContent, site } from "@/content/site";
import { chapterMetadata } from "@/lib/chapter-metadata";
import { askDisplay, askDot } from "./fonts";

const chapter = chapterContent.ask;

const suggestedQuestions = [
  "What are his strongest projects?",
  "What is The Odyssey?",
  "What is his tech stack?",
  "What hackathons has he won?",
];

const categories: AskCategory[] = [
  {
    key: "projects",
    label: "Projects",
    count: askProjects.length,
    prompt: "Tell me about his strongest projects.",
  },
  {
    key: "experience",
    label: "Experience",
    count: askExperience.length,
    prompt: "What is his work experience?",
  },
  {
    key: "skills",
    label: "Skills",
    count: askSkillGroups.length,
    prompt: "What is his tech stack?",
  },
  {
    key: "honors",
    label: "Honors",
    count: askHonors.length,
    prompt: "What hackathons has he won?",
  },
];

const MANUAL_FAQ_IDS = [
  "who-is-ibtasaam",
  "what-does-he-do-now",
  "strongest-projects",
  "the-odyssey",
  "tech-stack",
  "hackathons",
  "teaching",
  "icpc",
  "availability",
  "contact",
] as const;

const STATION_DEFINITIONS = [
  {
    key: "projects",
    label: "Projects",
    prompt: "What are his strongest projects?",
    faqId: "strongest-projects",
  },
  {
    key: "odyssey",
    label: "Odyssey",
    prompt: "What is The Odyssey?",
    faqId: "the-odyssey",
  },
  {
    key: "stack",
    label: "Tech stack",
    prompt: "What is his tech stack?",
    faqId: "tech-stack",
  },
  {
    key: "hackathons",
    label: "Hackathons",
    prompt: "What hackathons has he won?",
    faqId: "hackathons",
  },
  {
    key: "contact",
    label: "Contact",
    prompt: "How can I contact him?",
    faqId: "contact",
  },
] as const;

function faqById(id: string) {
  return askFaqs.find((faq) => faq.id === id);
}

const manualFaqs: AskFaqItem[] = MANUAL_FAQ_IDS.flatMap((id) => {
  const faq = faqById(id);
  return faq ? [{ id: faq.id, question: faq.question, answer: faq.answer }] : [];
});

const footerStations: AskStation[] = STATION_DEFINITIONS.flatMap(
  ({ key, label, prompt, faqId }) => {
    const faq = faqById(faqId);
    return faq ? [{ key, label, prompt, question: faq.question, answer: faq.answer }] : [];
  },
);

const entryCount = categories.reduce((total, category) => total + category.count, 0);

export const metadata: Metadata = chapterMetadata(chapter);

export default function AskPage() {
  return (
    <div data-chapter="ask" className={`${askDisplay.variable} ${askDot.variable} ${styles.root}`}>
      <a className={styles.skip} href="#ask-record">
        Skip to Ask my AI
      </a>
      <AskBoot pieceCount={entryCount} />
      <AskMotion />
      <main className={styles.pageStack}>
        <AskHero categories={categories} entryCount={entryCount} />
        <ScanStage categories={categories} />
        <AskConsole
          categories={categories}
          starterQuestions={suggestedQuestions}
          contactEmail={site.email}
        />
        <AskManual faqs={manualFaqs} />
      </main>
      <AskFooter stations={footerStations} email={site.email} />
      <AskShortcut />
    </div>
  );
}
