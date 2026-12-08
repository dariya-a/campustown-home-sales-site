"""Independent answer key for Q1 to Q6 and the P1 insight, computed with pandas.

The site computes every number in the browser (js/). This script computes the same
answers a second way, so the two can be compared. It writes nothing.

Run from the repository root:

    python3 scripts/answer_key.py
"""
import pandas as pd

df = pd.read_csv("data/college_town_home_sales.csv",
                 dtype={"zipcode": str, "county_fips": str, "parcel_number": str})
df["city_state"] = df["city"] + ", " + df["state"]
valid = df[df["sale_price"].between(10_000, 5_000_000)].copy()   # inclusive on both ends
valid["year"] = valid["sale_date"].str[:4]
valid["dom"] = (pd.to_datetime(valid["contract_date"]) - pd.to_datetime(valid["list_date"])).dt.days

print(f"Rows: {len(df):,}   valid-price rows: {len(valid):,}\n")

print("Q1  median sale price by city (valid prices)")
print(valid.groupby("city_state")["sale_price"].median().sort_values(ascending=False).to_string(), "\n")

print("Q2  mean vs median by city (all rows), gap = (mean - median) / median")
g = df.groupby("city_state")["sale_price"].agg(["mean", "median"])
g["gap_pct"] = (g["mean"] - g["median"]) / g["median"] * 100
print(g.sort_values("gap_pct", ascending=False).round(1).to_string(), "\n")

print("Q3  rank by mean sale price, all rows vs valid prices (1 = highest)")
r = pd.DataFrame({
    "rank_all": df.groupby("city_state")["sale_price"].mean().rank(ascending=False, method="min"),
    "rank_valid": valid.groupby("city_state")["sale_price"].mean().rank(ascending=False, method="min"),
})
r["moved_up_by"] = r["rank_all"] - r["rank_valid"]
print(r.sort_values("rank_valid").to_string(), "\n")

print("Q4  % change in median sale price 2024 -> 2025 by campus area")
m = valid.pivot_table(index="university", columns="year", values="sale_price", aggfunc="median")
m["pct_change"] = (m["2025"] - m["2024"]) / m["2024"] * 100
print(m[["2024", "2025", "pct_change"]].sort_values("pct_change", ascending=False).round(1).to_string(), "\n")

print("Q5  median days on market by campus area (rows with both dates)")
print(valid.dropna(subset=["dom"]).groupby("university")["dom"].median().sort_values().to_string(), "\n")

print("Q6  total tax / total sale price by campus area (0 < tax < 10% of price)")
t = valid[(valid["tax_annual_amount"] > 0) & (valid["tax_annual_amount"] < 0.1 * valid["sale_price"])]
s = t.groupby("university")[["tax_annual_amount", "sale_price"]].sum()
print((s["tax_annual_amount"] / s["sale_price"] * 100).sort_values(ascending=False).round(2).to_string(), "\n")

print("P1  median days on market: blanks left out vs blanks treated as 0")
p1 = pd.DataFrame({
    "blanks_left_out": valid.groupby("university")["dom"].median(),
    "blanks_as_zero": valid.assign(d0=valid["dom"].fillna(0)).groupby("university")["d0"].median(),
    "missing_pct": valid.groupby("university")["dom"].apply(lambda x: x.isna().mean() * 100).round(1),
})
print(p1.sort_values("blanks_left_out", ascending=False).to_string())
