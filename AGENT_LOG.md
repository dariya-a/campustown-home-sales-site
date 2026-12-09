# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-11-10: Median sale price bar chart

- **Asked:** "Read AGENTS.md and docs/data_description_sheet.md first. Then add a horizontal bar chart of the median sale price for each city above the table on index.html. Keep the table and the $10,000 rule as they are"
- **Agent produced:** `scripts/city_median_sale_price.py`, which writes `data/city_median_sale_price.json` from the CSV (median of sales of $10,000 or more, per city). `index.html` now draws the horizontal bar chart from that file. The page had no table or $10,000 rule to keep, so none was added.
- **Checked or changed:** The agent checked the medians against the SQLite file for the top and bottom cities, and confirmed that 40 rows fall under $10,000, matching the description sheet. It rendered the page at desktop and phone widths with no horizontal overflow. Still to check: the live page after the change is merged to main.

## 2026-12-08: Part 2, building the final report site

All work in this entry was done in one session with Claude (Claude Opus 5.5) in the Claude app. The agent read the assignment and the Part 2 guide on Canvas in the app's browser, then worked on this repository in a cloud coding session.

- **Asked:** "can you access the Website Project - College-Town Home Sales (Part 2 - Final Project) and complete the steps it needs to be done to finish with help of AI"
- **Agent produced:** Before writing site code, it computed an answer key for Q1 to Q10 in pandas (now `scripts/answer_key.py`). It then built the site in rounds, each a branch merged into main:
  1. Round 1: Q1 to Q6, each with a written answer and a chart computed in the browser.
  2. Round 2: Q7 to Q10 with their own controls, recomputed live.
  3. Round 3: the Explore section with all ten required features (filters and key numbers, map filter, living-area slider with number inputs, garage/basement/fireplace filter, shareable link, comparison, sortable table, responsive layout, light/dark mode, Data and methods).
  4. Round 4: the Insights section (P1, P2).
  5. Design rounds 1 to 3: chart finish on phones, styled controls with hover and focus states, then layout and finishing touches.
- **Checked or changed:**
  - Every answer on the page matched the pandas key at the default settings. A filtered view was also checked: Purdue, 2025, 3 bedrooms, 1,500 to 2,500 sq ft, garage yes gave 448 sales and a median of $320,000 both ways.
  - **Where the agent got something wrong:** the Part 1 chart (also made by the agent) only dropped sales under $10,000 and had no $5,000,000 cap, so it showed Chapel Hill at $735,000 instead of $734,000. It was replaced. In round 1, the agent's first page pointed at a Chart.js file name that does not exist in the version it chose, so no charts drew. A test in a headless browser caught that. The "Loading" message also never disappeared, because a CSS `display` rule overrode `hidden`, and a screenshot caught that. On phones, the Q3, Q4 and Q6 chart labels collided; design round 1 fixed them.
  - Ties: Q5 has a four-way tie for the fastest campus area (7.0 days), and the default Q8 range has a three-way tie (6.0 days). The site reports all of them.
  - Checked that nothing scrolls sideways at 390 px wide, and that the charts and map stay readable in dark mode.

## 2026-12-08: Fixes from testing the live site on my phone

- **Asked:** "i think the phone view does not look good can you fix it so that it fits the user view requirements", then "now it looks not proportional on the website, can you fix it?", then "why on my phone view these features are not working, nothing is being changed after choosing a particular section", each with screenshots.
- **Agent produced:** Design rounds 4 to 7. The map moved to OpenStreetMap tiles. The phone table became compact cards with a Sort by menu. The price chart got a fixed height. A "Showing only ..." notice with a "Show all cities" button now appears when a place filter is on. The phone sort button says A to Z for text columns. The Pages workflow now waits and retries, because several deploys failed with a GitHub artifact error.
- **Checked or changed:** These were problems the agent's own tests missed, and I found them by using the site on my phone. The map showed an "API KEY REQUIRED" watermark, because CARTO tiles now need a key. The price chart stretched to about three times its height in my browser. The sort seemed broken, because a map tap had filtered the table to one city. I checked each fix on my phone after it went live.
