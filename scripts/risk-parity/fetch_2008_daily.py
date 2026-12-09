#!/usr/bin/env python3
"""Fetch daily adjusted-close prices for SPY and IEF across 2007-10-01 to 2009-12-31."""
import datetime
import json
import os
import urllib.request

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "crash2008_daily.json")
P1 = int(datetime.datetime(2007, 10, 1, tzinfo=datetime.timezone.utc).timestamp())
P2 = int(datetime.datetime(2010, 1, 1, tzinfo=datetime.timezone.utc).timestamp())


def fetch(ticker):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}?period1={P1}&period2={P2}&interval=1d"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        raw = json.loads(r.read().decode("utf-8"))
    res = raw["chart"]["result"][0]
    ts = res["timestamp"]
    adj = res["indicators"]["adjclose"][0]["adjclose"]
    out = {}
    for t, px in zip(ts, adj):
        if px is None:
            continue
        d = datetime.datetime.fromtimestamp(t, tz=datetime.timezone.utc).strftime("%Y-%m-%d")
        out[d] = round(float(px), 6)
    return out


def main():
    data = {"SPY": fetch("SPY"), "VTI": fetch("VTI"), "IEF": fetch("IEF")}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
    print(f"Saved SPY ({len(data['SPY'])}), VTI ({len(data['VTI'])}), and IEF ({len(data['IEF'])}) days to {OUT}")


if __name__ == "__main__":
    main()
