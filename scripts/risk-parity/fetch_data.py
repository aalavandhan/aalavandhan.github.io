#!/usr/bin/env python3
"""Fetch monthly adjusted-close (total return) history for ETFs from Yahoo Finance."""

import datetime
import json
import os
import time
import urllib.request

TICKERS = [
    # Core US Equities
    "SPY",   # S&P 500
    "QQQ",   # Nasdaq-100 / US Large Growth
    "VTV",   # US Large Value (2004+)
    "IWD",   # Russell 1000 Value (2000+)
    "IJS",   # S&P 600 Small-Cap Value (2000+)
    "VBR",   # Vanguard Small-Cap Value (2004+)
    # International & EM
    "EFA",   # Developed ex-US (2001+)
    "EEM",   # Emerging Markets (2003+)
    "DEM",   # EM High Dividend / Value (2007+)
    # Bonds & Cash
    "TLT",   # 20+ Yr Treasuries (2002+)
    "IEF",   # 7-10 Yr Treasuries (2002+)
    "TIP",   # TIPS (2003+)
    "SHY",   # 1-3 Yr Treasuries (2002+)
    "EMB",   # EM Bonds (2007+)
    # Commodities & Real Assets
    "GLD",   # Gold (2004+)
    "DBC",   # Broad Commodities (2006+)
    "VNQ",   # US REITs (2004+)
    "IGF",   # Global Infrastructure (2007+)
    # Factors & Alternatives
    "USMV",  # Min Vol (2011+)
    "SCHD",  # Dividend Value (2011+)
    "QUAL",  # Quality (2013+)
    "DBMF",  # Managed Futures (2019+)
    "KMLM",  # Managed Futures (2020+)
]

OUT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "etf_monthly.json")


def fetch_ticker(ticker: str) -> dict:
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}?range=max&interval=1mo"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = json.loads(resp.read().decode("utf-8"))
    result = raw["chart"]["result"][0]
    timestamps = result["timestamp"]
    adj = result["indicators"]["adjclose"][0]["adjclose"]
    series = {}
    for ts, px in zip(timestamps, adj):
        if px is None:
            continue
        dt = datetime.datetime.fromtimestamp(ts, tz=datetime.timezone.utc)
        ym = dt.strftime("%Y-%m")
        series[ym] = round(float(px), 6)
    return series


def main():
    data = {}
    for ticker in TICKERS:
        try:
            series = fetch_ticker(ticker)
            months = sorted(series.keys())
            data[ticker] = series
            print(f"{ticker:5s}: {len(months):4d} months ({months[0]} -> {months[-1]})")
        except Exception as exc:
            print(f"{ticker:5s}: FAILED ({exc})")
        time.sleep(0.15)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, sort_keys=True)
    print(f"Saved {len(data)} tickers to {OUT_PATH}")


if __name__ == "__main__":
    main()
