# Scripts

`answer_key.py` recomputes the answers to Q1 to Q6 and the numbers in Insight P1 with pandas, as an independent check of the numbers the site computes in the browser. It reads `data/college_town_home_sales.csv` and writes no files.

Run it from the repository root:

```
python3 scripts/answer_key.py
```

The site does not use any file made by a script: it loads the CSV directly.
