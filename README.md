# College-Town Home Sales: what homes cost near 11 university campuses

A one-page data report and explorer for 35,442 home sales in 18 cities around 11 US university campuses. It answers ten business questions about prices, days on market, property taxes and location, each with the exact numbers and a chart. It also lets visitors filter the sales and explore them on their own.

## Live site

https://dariya-a.github.io/campustown-home-sales-site/

## What this site is for

For anyone comparing housing markets in college towns, such as a family relocating for a university job, an investor, or a student analyst. The site has four parts:

- **Explore the market.** Filters for campus area, city, year, bedrooms, price, living area (a slider plus number inputs), garage, basement and fireplace. Key numbers, a clickable map, a price distribution, a side-by-side comparison and a sortable table all update with the filters. Every setting is kept in the page address, so a copied link reopens the same view.
- **Ten questions (Q1 to Q10).** Q1 to Q6 answer fixed questions for the full dataset, such as which city has the highest median price, which cities change rank when extreme prices are removed, and where the tax burden is highest. Q7 to Q10 have their own controls (bedrooms, a price range, a city and year, a budget), and the answers recompute live.
- **Insights.** P1 shows how treating a blank date as zero days on market would distort the results. P2 describes building the site with a coding agent instead of a notebook.
- **Data and methods.** The rules behind every number.

There is a light and a dark mode, and the layout works on phones, tablets and desktops.

## Data notes

- **Price rule.** A valid price is a `sale_price` from $10,000 to $5,000,000, inclusive (35,371 of 35,442 sales). This removes clear errors such as a $0 sale, along with 31 very high sales. Every figure uses valid prices except Q2 and Q3, which also use all rows as the questions ask, and Q9, which counts all rows with a sale date. Amounts that visitors type are capped at $5,000,000.
- **Days on market** is `contract_date` minus `list_date`, using only rows that have both dates. A blank date is never treated as zero (see Insight P1).
- **City** is city and state together (18 values). **Campus area** is the `university` column (11 values).
- **Year and month** come from `sale_date`.
- **Medians** are used unless a question asks for a mean.
- **Q6 tax burden** uses rows with a tax amount above $0 and below 10% of the sale price, which removes errors such as a $1,000,000,000 tax bill.
- **Missing values.** Blank garage, basement and fireplace values count as Unknown, not No. A living area of 0 or blank is left out of living-area figures.
- **Duplicates.** Rows are never removed for sharing a street address; `listing_id` is the key.
- **Ties** are reported together (for example, Q5 has a four-way tie for the fastest market).
- `home_type` is not used, because the data description shows it is unreliable.

All numbers are computed in the browser from `data/college_town_home_sales.csv`. `scripts/answer_key.py` recomputes Q1 to Q6 and the P1 insight with pandas as an independent check: `python3 scripts/answer_key.py`. It writes no files.

## Tools we used

- **Coding agent:** Claude, model Claude Opus 5.5, in the Claude app with a cloud coding session. See `AGENT_LOG.md`.
- **Site:** plain HTML, CSS and JavaScript, with no build step. GitHub Pages publishes the repository as it is.
- **Libraries (loaded from jsDelivr):** [PapaParse](https://www.papaparse.com/) to read the CSV, [Chart.js](https://www.chartjs.org/) with [chartjs-plugin-datalabels](https://chartjs-plugin-datalabels.netlify.app/) for charts, and [Leaflet](https://leafletjs.com/) with OpenStreetMap tiles for the map (inverted with a CSS filter in dark mode).
- **Fonts:** Fraunces (headings) and Inter (text), from Google Fonts.
- **Checking:** pandas (`scripts/answer_key.py`).

### Files

| Path | What it is |
|---|---|
| `index.html` | The page |
| `css/style.css` | Styles, light and dark themes |
| `js/data.js` | Loads the CSV, the price rule, medians and formatting |
| `js/questions.js` | Q1 to Q6 |
| `js/interactive.js` | Q7 to Q10 |
| `js/explore.js` | Filters, key numbers, map, comparison, sortable table |
| `js/insights.js` | Insight P1 |
| `js/state.js`, `js/ui.js` | Shared settings, kept in the page address |
| `js/charts.js`, `js/theme.js` | Theme-aware charts and the light/dark toggle |
| `scripts/answer_key.py` | Independent pandas check of the answers |
| `data/` | The dataset (unchanged) |

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
