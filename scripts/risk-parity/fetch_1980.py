#!/usr/bin/env python3
"""Fetch 1980-2026 series for Stocks (VFINX), Gold (datasets/gold-prices + GLD),
10Y Treasury yield (FRED GS10), and US Housing (FRED USSTHPI)."""
import csv
import datetime
import io
import json
import os
import urllib.request

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets_1980.json")


def fetch_text(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8")


def fetch_yahoo_monthly(ticker, start_year=1980):
    p1 = int(datetime.datetime(start_year, 1, 1, tzinfo=datetime.timezone.utc).timestamp())
    p2 = int(datetime.datetime(2026, 11, 1, tzinfo=datetime.timezone.utc).timestamp())
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}?period1={p1}&period2={p2}&interval=1mo"
    raw = json.loads(fetch_text(url))
    res = raw["chart"]["result"][0]
    out = {}
    for ts, px in zip(res["timestamp"], res["indicators"]["adjclose"][0]["adjclose"]):
        if px is None:
            continue
        ym = datetime.datetime.fromtimestamp(ts, tz=datetime.timezone.utc).strftime("%Y-%m")
        out[ym] = round(float(px), 6)
    return out


def fetch_fred_csv(series_id):
    url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series_id}"
    txt = fetch_text(url)
    out = {}
    for row in csv.reader(io.StringIO(txt)):
        if not row or row[0] == "observation_date" or len(row) < 2 or row[1] in ("", "."):
            continue
        out[row[0][:7]] = float(row[1])
    return out


def fetch_gold_monthly():
    url = "https://raw.githubusercontent.com/datasets/gold-prices/main/data/monthly.csv"
    txt = fetch_text(url)
    out = {}
    for row in csv.DictReader(io.StringIO(txt)):
        if row.get("Date") and row.get("Price"):
            out[row["Date"][:7]] = float(row["Price"])
    return out


def main():
    data = {}
    data["VFINX"] = fetch_yahoo_monthly("VFINX", 1980)
    print("VFINX:", len(data["VFINX"]), min(data["VFINX"]), "->", max(data["VFINX"]))
    data["GOLD"] = fetch_gold_monthly()
    print("GOLD:", len(data["GOLD"]), min(data["GOLD"]), "->", max(data["GOLD"]))
    data["GS10"] = fetch_fred_csv("GS10")
    print("GS10:", len(data["GS10"]), min(data["GS10"]), "->", max(data["GS10"]))
    data["USSTHPI"] = fetch_fred_csv("USSTHPI")
    print("USSTHPI:", len(data["USSTHPI"]), min(data["USSTHPI"]), "->", max(data["USSTHPI"]))
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
    print("Saved to", OUT)


if __name__ == "__main__":
    main()
