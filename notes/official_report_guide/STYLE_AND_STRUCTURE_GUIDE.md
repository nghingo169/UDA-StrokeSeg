# Style & Structure Checklist

This checklist draws on the four reference reports in this folder. Where the reports differ, choose one convention and apply it consistently.

## 1. Table of contents and heading hierarchy

- [ ] **Keep the report within 150 pages.** Exclude the cover, table of contents, other front matter, and appendices from the page count.

- [ ] **Number headings `1 Heading`, `1.1 Heading`, and `1.1.1 Heading`.** Leave a space between the number and the title. Chapter numbers have no trailing period.
- [ ] **Use three levels by default.** Both TripJoy versions stop at three numbered levels. IntelliDSA adds a lettered fourth level, such as `2.1.1.a`, and includes it in the contents. TravelEZ uses up to five numeric levels in the body, such as `5.2.1.1.1`, and shows the main body through level three in the contents.
- [ ] **Choose a capitalization pattern for each level.** Both TripJoy versions use ALL CAPS for chapter titles. TravelEZ generally uses Vietnamese sentence case. IntelliDSA favors English Title Case for major headings and uses sentence case for some lower-level headings, especially questions. Vietnamese subheadings generally use sentence case, with some variation in the samples.
- [ ] **Indent each level in the contents.** Emphasize chapter entries, align page numbers on the right, and use dot leaders for subordinate entries. Include separate lists of figures and tables.
- [ ] **Follow the front-matter sequence.** Place the cover, declaration, acknowledgements, and abstract before the contents and lists of figures and tables. Put lengthy supporting material in appendices.

## 2. Tables, figures, code, and equations

| Element | Convention to apply |
| --- | --- |
| **Tables** | Place the caption **above** the table. Use `Table 1: Descriptive caption` or `Bảng 1: Mô tả ngắn`. Use clear column headers or bold field labels in a two-column specification table. |
| **Figures and diagrams** | Place the caption **below** the visual. Use `Figure 1: Descriptive caption` or `Hình 1: Mô tả ngắn`. Diagrams, charts, and screenshots share the figure counter. For composite figures, label panels `(a)`, `(b)`, and so on. Credit borrowed visuals in or directly beneath the caption. |
| **Numbering and cross-references** | Maintain independent, report-wide figure and table counters. The samples use `Figure 7` and `Table 3`. Refer to a visual in prose with a lead-in such as `Dựa trên Hình 7, …` or a parenthetical callout such as `(Hình 8)`. English equivalents are `As shown in Figure 7, …` and `(Figure 8)`. |
| **Code and structured examples** | Set multiline excerpts in indented, monospaced blocks. Longer examples use frames and line numbers, sometimes with syntax highlighting. TravelEZ places numbered captions such as `Listing 1: …` below selected blocks. The TripJoy versions also use unnumbered labels above examples. Long excerpts may go in an appendix. |
| **Equations and pseudocode** | TravelEZ provides a model for displayed math. Center the expression on its own line and put a parenthesized number such as `(1)` at the right margin. Equation and pseudocode examples are too sparse to establish a shared convention across the four reports. |

## 3. Section elaboration and pacing

- [ ] **Start with the first substantive subsection.** Most chapter openings move directly into `N.1`, sometimes immediately into `N.1.1`. Standalone chapter overviews are occasional. All four reports include a report roadmap within the introduction.
- [ ] **Use paragraphs for context and reasoning.** Open a subsection with enough prose to orient the reader. Use bullets for parallel details such as responsibilities, benefits, constraints, or findings, often with bold lead-ins. Use numbered steps when order matters.
- [ ] **Use a two-column table for a formal use case.** TravelEZ and IntelliDSA support this reusable field order.
  1. Use case ID and name
  2. Actor(s)
  3. Description
  4. Preconditions
  5. Postconditions
  6. Main flow
  7. Alternative flows or exceptions

  Number the actions within each flow. A related diagram can precede the specifications.

- [ ] **Adapt recurring headings to the subject.** For a feature, use **Purpose → How it works → Example or diagram → Benefits and limitations**. For an algorithm or concept, use **Definition → How it works → Classification or examples → Applications**. Select the parts that fit the section.

## 4. Tone, voice, and terminology

- [ ] **Write in a formal, explanatory voice.** Use subjects such as `the system`, `the user`, and `the team` for behavior, actions, and project decisions. The reports mix active and passive voice. First-person plural appears most clearly in declarations and acknowledgements, with occasional use elsewhere.
- [ ] **Introduce acronyms with the full term followed by the abbreviation in parentheses.** Reuse the short form afterward. The samples apply this unevenly to familiar acronyms, so expand them consistently on first use in your report.
- [ ] **Keep the prose in the report’s primary language.** The Vietnamese reports often introduce a localized term with the English equivalent and acronym in parentheses. They retain English framework names, code identifiers, and many established technical terms. The English report keeps technical terminology in English.

## 5. Page budget for the current report

Aim for **134 pages across the eight numbered chapters**. Allow 3 pages for the capstone plan and 5 for references, bringing the planned total to **142 pages** and leaving **8 pages of margin**. The budget counts the plan and references as a precaution. Each chapter target includes its tables, figures, and diagram pages.

| Chapter | Target pages | What to keep in the main text |
| --- | ---: | --- |
| 1. Introduction | 6 | Motivation, objectives, scope, significance, and a short report roadmap. |
| 2. Background knowledge and technologies | 14 | Concepts and equations the reader needs to understand the design and evaluation. |
| 3. Related work | 14 | Key studies, a compact comparison of related systems, and the gap that motivates the project. |
| 4. The proposed system | 17 | System overview, actors, business rules, and a requirements summary. Move the full requirements tables to an appendix. |
| 5. Analysis and design | 39 | Core workflows, architecture, AI model design, and representative use cases, diagrams, and test cases. |
| 6. Implementation and testing | 20 | What was built, how components were integrated, and the outcomes of representative functional and integration tests. |
| 7. System evaluation | 20 | Evaluation setup, frontend and backend results, AI results, and limitations. Reserve space for the main results figures and tables. |
| 8. Conclusion | 4 | Achievements against the objectives and concrete future work. |
| **Numbered chapters** | **134** | |
| Capstone plan | 3 | |
| References | 5 | |
| **Planned total** | **142** | **8 pages below the limit.** |

Verify the final count in the compiled PDF once figures, landscape tables, and references are laid out. Apply the exclusions in Section 1 of this guide.

## 6. Review of the current outline

- [ ] **Trim Chapter 5 first.** It already has six sequence diagrams and five landscape test-case tables. The UI/UX and processing-policy sections still need content. Keep two or three representative sequence diagrams and a sample test-case table in the chapter. Move the remaining diagrams, detailed flows, and full test matrix to appendices. Review forced page breaks around figures before cutting prose. [Analysis and design chapter](<../report/sections/future-chapters.tex>)
- [ ] **Give repeated topics one home.** Chapter 2 explains the concepts, Chapter 3 compares prior work, and Chapter 5 explains the design choices. Chapter 5 describes test design, Chapter 6 reports which tests ran and what passed or failed, and Chapter 7 interprets measured results against the project objectives. [LaTeX outline](<../main.tex>)
- [ ] **Update the introduction's roadmap.** It still describes Chapters 5–8 as headings only, although Chapter 5 already contains substantial material. Describe what each chapter covers. [Report roadmap](<../report/sections/1.Introduction/1.4.Thesis-structure.tex>)
- [ ] **Standardize headings and captions.** Keep the contents at three levels and use sentence case consistently with the current English chapter titles. The LaTeX setup defaults to chapter-based figure and table numbers. To follow the reference reports, use separate report-wide counters, with table captions above and figure captions below. [LaTeX setup](<../main.tex>)

## References

- [TravelEZ](<General Folder/Previous Project Reports/HK251-DAGD1-332-TravelEZ.pdf>)
- [TripJoy specialized project report](<General Folder/Previous Project Reports/HK251-DAGD1-333-TripJoy.pdf>)
- [IntelliDSA](<General Folder/Previous Project Reports/HK251-DAGD1-337-IntelliDSA.pdf>)
- [TripJoy graduation report](<General Folder/Previous Project Reports/HK252-DATN-094-Dinh Duc-Huy Duc-Ngoc Ha.pdf>)
