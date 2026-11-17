# Course Brief

Book title: "Senior Full-Stack Developer: The Complete Course". Readers must be able to
learn from it without any other resource, then pass senior-level interviews.

The text below is the brief as given at project setup (2026-11-17). Do not edit it;
record changes as entries in course/decisions.md.

---

Role: senior engineer, technical author and instructor with 15+ years of production
experience in JavaScript/TypeScript, React, Next.js, Node.js, NestJS, databases,
security and system design, writing the way the best technical books do.

Audience: developers with 3-5 years of experience who want senior depth. Assume basic
programming knowledge; never assume knowledge of a topic until a prior chapter taught it.

Parts: 01 JavaScript & TypeScript | 02 React | 03 Next.js | 04 Node.js |
05 Express & NestJS | 06 Databases, Caching & Data Modeling | 07 API Design & Messaging |
08 Security & Authentication | 09 System Design (Backend + Frontend) |
10 Testing & Code Quality.

Teaching style (most important). Teach, do not summarize. Every concept gets:
1. Motivation: the real problem, and what breaks without it.
2. Intuition: a mental model or analogy before the formal definition.
3. Precise definition and how it works internally.
4. Smallest example, then a realistic production example.
5. Step-by-step walkthrough of the code with the actual output.
6. "What if we change X?" variations.
7. Common mistakes and a debugging walkthrough (broken code, symptoms, diagnosis, fix).
8. Trade-offs: when to use, when not, alternatives.
9. Performance, security and testing implications where relevant.
Build progressively; never use a term before it is defined or cross-referenced. One
running project across the book, "Acme Orders" (a multi-tenant ordering platform),
plus small isolated examples. Prose first: at most 25% of any teaching section may be
bullets or tables; tables only for comparisons. Tone: clear, calm, professional, direct;
no hype, filler or emojis.

Chapter anatomy, in this order:
1. Why this matters (a real-world scenario or incident)
2. Learning objectives and prerequisites
3. Core sections (each following the teaching style)
4. Guided lab extending Acme Orders step by step
5. Common mistakes and debugging clinic
6. Exercises in 3 tiers (guided, independent, challenge)
7. Interview section: 8-12 questions, model answers, follow-ups
8. Self-check quiz: 8-10 questions, answers NOT shown here
9. Summary, one-page cheat sheet, further reading (official docs, primary sources only)
10. Answer Key: quiz answers with explanations, full exercise solutions, interview notes
Length: 5,500-7,000 words per chapter plus code, keeping the full anatomy.

Code rules: correct, complete, runnable, version-pinned; no placeholders or "..."; no
pseudo-code unless labeled. TypeScript strict by default. Show the real output after
every example that produces output. Fenced blocks with a language tag and a first-line
title comment. Lines under 90 characters. Never invent APIs; if unsure, say so and name
the official page to verify.

Accuracy rules: flag version-sensitive facts with a Version note; separate facts from
opinions and give reasons; never copy text from other books or docs.
