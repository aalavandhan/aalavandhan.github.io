#!/usr/bin/env python3
"""
Portfolio, Risk-Parity, and Efficient Frontier analysis for the draft post.
Pure Python (no numpy/scipy required). Outputs:
  - stdout summary tables
  - assets/js/risk-parity/data.js  (structured JSON for D3 interactive charts)
"""

import csv
import json
import math
import os
import random

BASE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(BASE, "..", ".."))
ETF_PATH = os.path.join(BASE, "etf_monthly.json")
TBILL_PATH = os.path.join(REPO, "scripts", "buffetts-leverage", "tb3ms.csv")
OUT_JS = os.path.join(REPO, "assets", "js", "risk-parity", "data.js")


def load_tbills():
    tb = {}
    with open(TBILL_PATH, "r", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            ym = row["observation_date"][:7]
            if row["TB3MS"]:
                tb[ym] = float(row["TB3MS"]) / 100.0 / 12.0  # monthly decimal
    return tb


def load_returns(etf_data, tickers, start_ym, end_ym):
    """Build aligned monthly total returns for tickers over [start_ym, end_ym]."""
    # Need one month before start_ym to compute start_ym return
    all_months = sorted(set.intersection(*(set(etf_data[t].keys()) for t in tickers)))
    months_in_range = [m for m in all_months if start_ym <= m <= end_ym]
    rets = {t: [] for t in tickers}
    valid_months = []
    for m in months_in_range:
        idx = all_months.index(m)
        if idx == 0:
            continue
        prev = all_months[idx - 1]
        valid_months.append(m)
        for t in tickers:
            p0 = etf_data[t][prev]
            p1 = etf_data[t][m]
            rets[t].append((p1 / p0) - 1.0)
    return valid_months, rets


def mean(xs):
    return sum(xs) / len(xs)


def std(xs):
    m = mean(xs)
    return math.sqrt(sum((x - m) ** 2 for x in xs) / (len(xs) - 1))


def cov_matrix(tickers, rets):
    n = len(tickers)
    T = len(rets[tickers[0]])
    means = [mean(rets[t]) for t in tickers]
    cov = [[0.0] * n for _ in range(n)]
    for i in range(n):
        xi = rets[tickers[i]]
        mi = means[i]
        for j in range(i, n):
            xj = rets[tickers[j]]
            mj = means[j]
            c = sum((xi[k] - mi) * (xj[k] - mj) for k in range(T)) / (T - 1)
            cov[i][j] = c * 12.0  # annualized
            cov[j][i] = c * 12.0
    return cov


def corr_matrix(tickers, rets):
    cov = cov_matrix(tickers, rets)
    n = len(tickers)
    vols = [math.sqrt(cov[i][i]) for i in range(n)]
    return [[cov[i][j] / (vols[i] * vols[j]) for j in range(n)] for i in range(n)]


def portfolio_stats(monthly_rets, rf_monthly):
    T = len(monthly_rets)
    wealth = 1.0
    peak = 1.0
    max_dd = 0.0
    curve = [1.0]
    for r in monthly_rets:
        wealth *= max(0.0001, 1.0 + r)
        if wealth > peak:
            peak = wealth
        dd = (wealth / peak) - 1.0
        if dd < max_dd:
            max_dd = dd
        curve.append(wealth)
    years = T / 12.0
    cagr = (wealth ** (1.0 / years)) - 1.0
    ann_mean = mean(monthly_rets) * 12.0
    ann_vol = std(monthly_rets) * math.sqrt(12.0)
    excess = [r - rf for r, rf in zip(monthly_rets, rf_monthly)]
    sharpe = (mean(excess) * 12.0) / (std(excess) * math.sqrt(12.0)) if std(excess) > 0 else 0.0
    # Sortino (downside deviation vs rf)
    down = [min(0.0, r - rf) ** 2 for r, rf in zip(monthly_rets, rf_monthly)]
    down_dev = math.sqrt(sum(down) / len(down)) * math.sqrt(12.0)
    sortino = (mean(excess) * 12.0) / down_dev if down_dev > 0 else 0.0
    calmar = cagr / abs(max_dd) if max_dd < 0 else 0.0
    return {
        "cagr": cagr,
        "ann_mean": ann_mean,
        "vol": ann_vol,
        "sharpe": sharpe,
        "sortino": sortino,
        "max_dd": max_dd,
        "calmar": calmar,
        "final_wealth": wealth,
        "curve": curve,
    }


def simulate_portfolio(weights_dict, rets, rf_monthly, leverage=1.0, borrow_spread_annual=0.0):
    """Monthly rebalanced portfolio with leverage L financed at rf + spread."""
    T = len(rf_monthly)
    spread_m = borrow_spread_annual / 12.0
    out = []
    for k in range(T):
        r_unlev = sum(w * rets[t][k] for t, w in weights_dict.items())
        if leverage == 1.0:
            out.append(r_unlev)
        else:
            cost = (leverage - 1.0) * (rf_monthly[k] + spread_m)
            out.append(leverage * r_unlev - cost)
    return out


def inverse_vol_weights(tickers, rets):
    vols = {t: std(rets[t]) * math.sqrt(12.0) for t in tickers}
    inv = {t: 1.0 / vols[t] for t in tickers}
    s = sum(inv.values())
    return {t: inv[t] / s for t in tickers}


def erc_weights(tickers, rets, iters=500):
    """True Equal Risk Contribution (Spinu / cyclical coordinate descent)."""
    cov = cov_matrix(tickers, rets)
    n = len(tickers)
    w = [1.0 / n] * n
    for _ in range(iters):
        # Marginal risk contribution: (Cov * w)_i
        cw = [sum(cov[i][j] * w[j] for j in range(n)) for i in range(n)]
        port_var = sum(w[i] * cw[i] for i in range(n))
        target = port_var / n
        for i in range(n):
            rc_i = w[i] * cw[i]
            if rc_i > 0:
                w[i] *= (target / rc_i) ** 0.5
        s = sum(w)
        w = [x / s for x in w]
    return {tickers[i]: w[i] for i in range(n)}


def project_simplex(v):
    """Euclidean projection onto probability simplex (w >= 0, sum(w) = 1)."""
    n = len(v)
    u = sorted(v, reverse=True)
    cssv = 0.0
    rho = -1
    for i in range(n):
        cssv += u[i]
        if u[i] - (cssv - 1.0) / (i + 1) > 0:
            rho = i
    theta = (sum(u[: rho + 1]) - 1.0) / (rho + 1)
    return [max(x - theta, 0.0) for x in v]


def solve_frontier(tickers, rets, rf_annual, n_points=35):
    """
    Compute long-only Markowitz efficient frontier via projected gradient descent
    minimizing: 0.5 * w' Sigma w - lam * (mu' w)   subject to w >= 0, sum(w) = 1.
    Also find exact min-var and max-Sharpe (tangency) portfolios.
    """
    n = len(tickers)
    mu = [mean(rets[t]) * 12.0 for t in tickers]
    cov = cov_matrix(tickers, rets)

    # Estimate Lipschitz constant (max row sum of cov)
    L = max(sum(abs(cov[i][j]) for j in range(n)) for i in range(n))
    step = 0.5 / max(L, 1e-6)

    def opt_for_lam(lam, w_init=None, iters=3000):
        w = list(w_init) if w_init else [1.0 / n] * n
        for _ in range(iters):
            grad = [sum(cov[i][j] * w[j] for j in range(n)) - lam * mu[i] for i in range(n)]
            w_new = project_simplex([w[i] - step * grad[i] for i in range(n)])
            diff = sum(abs(w_new[i] - w[i]) for i in range(n))
            w = w_new
            if diff < 1e-10:
                break
        ret = sum(w[i] * mu[i] for i in range(n))
        var = sum(w[i] * cov[i][j] * w[j] for i in range(n) for j in range(n))
        vol = math.sqrt(max(var, 1e-12))
        sharpe = (ret - rf_annual) / vol if vol > 0 else 0.0
        return {"w": w, "ret": ret, "vol": vol, "sharpe": sharpe}

    # Sweep lambda from 0 (min variance) up to high value (max return)
    lams = [0.0] + [0.005 * (1.28 ** k) for k in range(n_points + 8)]
    pts = []
    prev_w = None
    for lam in lams:
        res = opt_for_lam(lam, prev_w)
        prev_w = res["w"]
        pts.append(res)

    # Deduplicate points that are very close in vol/ret
    clean = []
    for p in pts:
        if not clean or (abs(p["vol"] - clean[-1]["vol"]) > 0.0008 or abs(p["ret"] - clean[-1]["ret"]) > 0.0008):
            clean.append(p)

    # Fine search for tangency (max Sharpe) along the curve
    best = max(clean, key=lambda p: p["sharpe"])
    # Refine around best lambda
    best_idx = pts.index(max(pts, key=lambda p: p["sharpe"]))
    lam_lo = lams[max(0, best_idx - 1)]
    lam_hi = lams[min(len(lams) - 1, best_idx + 1)]
    for k in range(40):
        lam = lam_lo + (lam_hi - lam_lo) * (k / 39.0)
        cand = opt_for_lam(lam, best["w"], iters=4000)
        if cand["sharpe"] > best["sharpe"]:
            best = cand

    return {
        "points": clean,
        "min_var": clean[0],
        "tangency": best,
        "mu": mu,
        "cov": cov,
    }


def main():
    with open(ETF_PATH, "r", encoding="utf-8") as f:
        etf_data = json.load(f)
    tbills = load_tbills()

    # =========================================================================
    # WINDOW 1: 2006-04 to 2026-10 (20.6 years, 247 months) — full All-Weather
    # =========================================================================
    core_tickers = ["SPY", "QQQ", "VTV", "VBR", "EFA", "EEM", "IEF", "TLT", "TIP", "GLD", "DBC", "VNQ"]
    months, rets = load_returns(etf_data, core_tickers, "2006-04", "2026-10")
    rf_monthly = [tbills[m] for m in months]
    rf_annual = mean(rf_monthly) * 12.0

    print(f"=== CORE WINDOW: {months[0]} to {months[-1]} ({len(months)} months, {len(months)/12:.1f} yrs) ===")
    print(f"Avg 3M T-bill rate: {rf_annual*100:.2f}%\n")

    # Individual asset stats
    asset_stats = {}
    print(f"{'Ticker':6s} {'CAGR':>7s} {'Mean':>7s} {'Vol':>7s} {'Sharpe':>7s} {'MaxDD':>8s}")
    for t in core_tickers:
        st = portfolio_stats(rets[t], rf_monthly)
        asset_stats[t] = st
        print(f"{t:6s} {st['cagr']*100:6.2f}% {st['ann_mean']*100:6.2f}% {st['vol']*100:6.2f}% {st['sharpe']:7.2f} {st['max_dd']*100:7.1f}%")

    spy_vol = asset_stats["SPY"]["vol"]

    # Build portfolios
    w_spy = {"SPY": 1.0}
    w_qqq_vtv_eq = {"QQQ": 0.5, "VTV": 0.5}
    w_qqq_vtv_rp = inverse_vol_weights(["QQQ", "VTV"], rets)
    w_6040 = {"SPY": 0.60, "IEF": 0.40}
    w_aw = {"SPY": 0.30, "TLT": 0.40, "IEF": 0.15, "GLD": 0.075, "DBC": 0.075}
    erc_universe = ["SPY", "VBR", "IEF", "TLT", "TIP", "GLD", "DBC"]
    w_erc = erc_weights(erc_universe, rets)

    print("\n--- Portfolio Weights ---")
    print("QQQ+VTV Risk Parity:", {k: round(v, 3) for k, v in w_qqq_vtv_rp.items()})
    print("ERC Multi-Asset:    ", {k: round(v, 3) for k, v in w_erc.items()})

    # Compute unlevered vols to find exact leverage to match SPY volatility
    def match_vol_lev(weights):
        r_unlev = simulate_portfolio(weights, rets, rf_monthly, leverage=1.0)
        v = std(r_unlev) * math.sqrt(12.0)
        return spy_vol / v

    lev_qqq_vtv = match_vol_lev(w_qqq_vtv_rp)
    lev_6040 = match_vol_lev(w_6040)
    lev_aw = match_vol_lev(w_aw)
    lev_erc = match_vol_lev(w_erc)

    portfolios_spec = [
        ("spy", "S&P 500 (SPY)", w_spy, 1.0, 0.0),
        ("qqq_vtv_5050", "QQQ + VTV (50/50)", w_qqq_vtv_eq, 1.0, 0.0),
        ("qqq_vtv_rp", "QQQ + VTV (Risk Parity)", w_qqq_vtv_rp, 1.0, 0.0),
        ("qqq_vtv_rp_lev", f"QQQ + VTV RP ({lev_qqq_vtv:.2f}x, SPY vol)", w_qqq_vtv_rp, lev_qqq_vtv, 0.0),
        ("p6040", "60/40 (SPY/IEF)", w_6040, 1.0, 0.0),
        ("p6040_lev", f"60/40 ({lev_6040:.2f}x, SPY vol)", w_6040, lev_6040, 0.0),
        ("aw", "All-Weather (1.0x)", w_aw, 1.0, 0.0),
        ("aw_lev", f"All-Weather ({lev_aw:.2f}x, SPY vol)", w_aw, lev_aw, 0.0),
        ("aw_lev_retail", f"All-Weather ({lev_aw:.2f}x, +3% margin)", w_aw, lev_aw, 0.03),
        ("erc", "Risk Parity 7-Asset (1.0x)", w_erc, 1.0, 0.0),
        ("erc_lev", f"Risk Parity 7-Asset ({lev_erc:.2f}x, SPY vol)", w_erc, lev_erc, 0.0),
        ("erc_lev_retail", f"Risk Parity 7-Asset ({lev_erc:.2f}x, +3% margin)", w_erc, lev_erc, 0.03),
    ]

    print(f"\n{'Portfolio':42s} {'Lev':>5s} {'CAGR':>7s} {'Vol':>7s} {'Sharpe':>7s} {'MaxDD':>8s} {'$1->':>7s}")
    port_results = {}
    for key, name, w, lev, spr in portfolios_spec:
        r = simulate_portfolio(w, rets, rf_monthly, leverage=lev, borrow_spread_annual=spr)
        st = portfolio_stats(r, rf_monthly)
        port_results[key] = {
            "key": key,
            "name": name,
            "weights": {k: round(v, 4) for k, v in w.items()},
            "leverage": round(lev, 3),
            "spread": spr,
            "cagr": round(st["cagr"] * 100, 2),
            "ann_mean": round(st["ann_mean"] * 100, 2),
            "vol": round(st["vol"] * 100, 2),
            "sharpe": round(st["sharpe"], 2),
            "sortino": round(st["sortino"], 2),
            "max_dd": round(st["max_dd"] * 100, 1),
            "calmar": round(st["calmar"], 2),
            "final_wealth": round(st["final_wealth"], 2),
            "curve": [round(x, 4) for x in st["curve"]],
        }
        print(f"{name:42s} {lev:4.2f}x {st['cagr']*100:6.2f}% {st['vol']*100:6.2f}% {st['sharpe']:7.2f} {st['max_dd']*100:7.1f}% ${st['final_wealth']:6.2f}")

    # Simple parity examples:
    # A) 50% QQQ + 50% VTV levered to QQQ vol parity
    l_vtv_to_qqq = asset_stats["QQQ"]["vol"] / asset_stats["VTV"]["vol"]
    r_vtv_to_qqq = simulate_portfolio({"VTV": 1.0}, rets, rf_monthly, leverage=l_vtv_to_qqq)
    r_qqq_vtv_par = [0.5 * a + 0.5 * b for a, b in zip(rets["QQQ"], r_vtv_to_qqq)]
    st_qv_par = portfolio_stats(r_qqq_vtv_par, rf_monthly)

    # B) 3-Asset Parity Basket (33% SPY + 33% IEF@2.29x + 33% GLD@0.86x), each brought to SPY vol
    trio_tickers = ["SPY", "IEF", "GLD"]
    trio_levs = {t: spy_vol / asset_stats[t]["vol"] for t in trio_tickers}
    trio_weights_eff = {t: trio_levs[t] / 3.0 for t in trio_tickers}  # sum = gross leverage (~1.38x)
    trio_gross = sum(trio_weights_eff.values())
    w_trio_unit = {t: w / trio_gross for t, w in trio_weights_eff.items()}  # normalized weights summing to 1

    r_trio_raw = simulate_portfolio(w_trio_unit, rets, rf_monthly, leverage=trio_gross)
    st_trio_raw = portfolio_stats(r_trio_raw, rf_monthly)
    trio_scale_to_spy = spy_vol / st_trio_raw["vol"]
    trio_total_lev = trio_gross * trio_scale_to_spy
    r_trio_spy = simulate_portfolio(w_trio_unit, rets, rf_monthly, leverage=trio_total_lev)
    st_trio_spy = portfolio_stats(r_trio_spy, rf_monthly)
    r_trio_ret = simulate_portfolio(w_trio_unit, rets, rf_monthly, leverage=trio_total_lev, borrow_spread_annual=0.03)
    st_trio_ret = portfolio_stats(r_trio_ret, rf_monthly)

    def pack_custom(key, name, w, lev, spr, st):
        return {
            "key": key,
            "name": name,
            "weights": {k: round(v, 4) for k, v in w.items()},
            "leverage": round(lev, 3),
            "spread": spr,
            "cagr": round(st["cagr"] * 100, 2),
            "ann_mean": round(st["ann_mean"] * 100, 2),
            "vol": round(st["vol"] * 100, 2),
            "sharpe": round(st["sharpe"], 2),
            "sortino": round(st["sortino"], 2),
            "max_dd": round(st["max_dd"] * 100, 1),
            "calmar": round(st["calmar"], 2),
            "final_wealth": round(st["final_wealth"], 2),
            "curve": [round(x, 4) for x in st["curve"]],
        }

    # Simple unlevered 33/33/33 basket of the exact same 3 assets (SPY, IEF, GLD)
    w_trio_simple = {"SPY": 1.0 / 3.0, "IEF": 1.0 / 3.0, "GLD": 1.0 / 3.0}
    r_trio_simple = simulate_portfolio(w_trio_simple, rets, rf_monthly, leverage=1.0)
    st_trio_simple = portfolio_stats(r_trio_simple, rf_monthly)

    port_results["trio_simple"] = pack_custom(
        "trio_simple", "Simple Basket: 33% SPY / 33% IEF / 33% GLD (1.0x)", w_trio_simple, 1.0, 0.0, st_trio_simple
    )
    port_results["qqq_vtv_par"] = pack_custom(
        "qqq_vtv_par", f"50% QQQ + 50% VTV ({l_vtv_to_qqq:.2f}x)", {"QQQ": 0.5, "VTV": 0.5 * l_vtv_to_qqq}, 0.5 + 0.5 * l_vtv_to_qqq, 0.0, st_qv_par
    )
    port_results["trio_raw"] = pack_custom(
        "trio_raw", f"3-Asset Parity: SPY/IEF/GLD ({trio_gross:.2f}x)", w_trio_unit, trio_gross, 0.0, st_trio_raw
    )
    r_trio_13x = simulate_portfolio(w_trio_unit, rets, rf_monthly, leverage=1.30)
    st_trio_13x = portfolio_stats(r_trio_13x, rf_monthly)
    port_results["trio_13x"] = pack_custom(
        "trio_13x", "3-Asset Parity (low vol, 1.30x)", w_trio_unit, 1.30, 0.0, st_trio_13x
    )
    r_trio_2x = simulate_portfolio(w_trio_unit, rets, rf_monthly, leverage=2.00)
    st_trio_2x = portfolio_stats(r_trio_2x, rf_monthly)
    port_results["trio_2x"] = pack_custom(
        "trio_2x", "3-Asset Parity (high return, 2.00x)", w_trio_unit, 2.00, 0.0, st_trio_2x
    )
    port_results["trio_spy"] = pack_custom(
        "trio_spy", f"3-Asset Parity @ SPY Vol ({trio_total_lev:.2f}x)", w_trio_unit, trio_total_lev, 0.0, st_trio_spy
    )
    port_results["trio_retail"] = pack_custom(
        "trio_retail", f"3-Asset Parity @ SPY Vol (+3% margin)", w_trio_unit, trio_total_lev, 0.03, st_trio_ret
    )

    # Efficient Frontier over core_tickers
    frontier = solve_frontier(core_tickers, rets, rf_annual)
    mv = frontier["min_var"]
    tg = frontier["tangency"]
    print("\n--- Efficient Frontier (2006-04 to 2026-10) ---")
    print(f"Min Variance: Ret={mv['ret']*100:.2f}%, Vol={mv['vol']*100:.2f}%, Sharpe={mv['sharpe']:.2f}")
    print("  Weights:", {core_tickers[i]: round(mv['w'][i], 3) for i in range(len(core_tickers)) if mv['w'][i] > 0.01})
    print(f"Tangency:     Ret={tg['ret']*100:.2f}%, Vol={tg['vol']*100:.2f}%, Sharpe={tg['sharpe']:.2f}")
    print("  Weights:", {core_tickers[i]: round(tg['w'][i], 3) for i in range(len(core_tickers)) if tg['w'][i] > 0.01})

    # Also test leveraging the Tangency portfolio to SPY vol
    w_tg = {core_tickers[i]: tg["w"][i] for i in range(len(core_tickers)) if tg["w"][i] > 1e-4}
    lev_tg = match_vol_lev(w_tg)
    r_tg_lev = simulate_portfolio(w_tg, rets, rf_monthly, leverage=lev_tg, borrow_spread_annual=0.0)
    st_tg_lev = portfolio_stats(r_tg_lev, rf_monthly)
    print(f"Tangency ({lev_tg:.2f}x, SPY vol): CAGR={st_tg_lev['cagr']*100:.2f}%, Vol={st_tg_lev['vol']*100:.2f}%, Sharpe={st_tg_lev['sharpe']:.2f}, MaxDD={st_tg_lev['max_dd']*100:.1f}%")

    # =========================================================================
    # WINDOW 2: 2019-06 to 2026-10 (7.4 years) — includes DBMF (Managed Futures)
    # =========================================================================
    recent_tickers = ["SPY", "QQQ", "VTV", "VBR", "DEM", "IGF", "TLT", "IEF", "TIP", "GLD", "DBC", "DBMF"]
    r_months, r_rets = load_returns(etf_data, recent_tickers, "2019-06", "2026-10")
    r_rf = [tbills[m] for m in r_months]
    r_spy_vol = std(r_rets["SPY"]) * math.sqrt(12.0)

    print(f"\n=== RECENT WINDOW (with Managed Futures DBMF): {r_months[0]} to {r_months[-1]} ({len(r_months)} months) ===")
    w_recent_erc = erc_weights(["SPY", "VBR", "DEM", "IGF", "TLT", "TIP", "GLD", "DBMF"], r_rets)
    lev_recent = r_spy_vol / (std(simulate_portfolio(w_recent_erc, r_rets, r_rf, 1.0)) * math.sqrt(12.0))
    recent_specs = [
        ("spy", "S&P 500 (SPY)", {"SPY": 1.0}, 1.0),
        ("qqq_vtv_rp", "QQQ + VTV (Risk Parity)", inverse_vol_weights(["QQQ", "VTV"], r_rets), 1.0),
        ("p6040", "60/40 (SPY/IEF)", {"SPY": 0.6, "IEF": 0.4}, 1.0),
        ("aw", "All-Weather (1.0x)", w_aw, 1.0),
        ("recent_erc", "Aug-2025 Diversified ERC (1.0x)", w_recent_erc, 1.0),
        ("recent_erc_lev", f"Aug-2025 Diversified ERC ({lev_recent:.2f}x)", w_recent_erc, lev_recent),
    ]
    recent_results = {}
    for key, name, w, lev in recent_specs:
        r = simulate_portfolio(w, r_rets, r_rf, leverage=lev)
        st = portfolio_stats(r, r_rf)
        recent_results[key] = {
            "name": name,
            "leverage": round(lev, 2),
            "cagr": round(st["cagr"] * 100, 2),
            "vol": round(st["vol"] * 100, 2),
            "sharpe": round(st["sharpe"], 2),
            "max_dd": round(st["max_dd"] * 100, 1),
        }
        print(f"{name:38s} {lev:4.2f}x CAGR={st['cagr']*100:6.2f}% Vol={st['vol']*100:6.2f}% Sharpe={st['sharpe']:5.2f} MaxDD={st['max_dd']*100:6.1f}%")

    # =========================================================================
    # Financing cost sensitivity sweep for Risk Parity 7-Asset at SPY vol
    # =========================================================================
    spreads = [0.0, 0.005, 0.01, 0.02, 0.03, 0.04, 0.05]
    cost_sweep = []
    for sp in spreads:
        r_erc_sp = simulate_portfolio(w_erc, rets, rf_monthly, leverage=lev_erc, borrow_spread_annual=sp)
        st_erc_sp = portfolio_stats(r_erc_sp, rf_monthly)
        r_aw_sp = simulate_portfolio(w_aw, rets, rf_monthly, leverage=lev_aw, borrow_spread_annual=sp)
        st_aw_sp = portfolio_stats(r_aw_sp, rf_monthly)
        cost_sweep.append({
            "spread_pct": round(sp * 100, 1),
            "erc_cagr": round(st_erc_sp["cagr"] * 100, 2),
            "erc_sharpe": round(st_erc_sp["sharpe"], 2),
            "aw_cagr": round(st_aw_sp["cagr"] * 100, 2),
            "aw_sharpe": round(st_aw_sp["sharpe"], 2),
        })

    # Correlation matrix for core 7-asset ERC + QQQ + VTV
    corr_tickers = ["SPY", "QQQ", "VTV", "VBR", "IEF", "TLT", "TIP", "GLD", "DBC"]
    cmat = corr_matrix(corr_tickers, rets)

    # Also compute exact realized CAGR for each frontier point
    for p in frontier["points"]:
        w_p = {core_tickers[i]: p["w"][i] for i in range(len(core_tickers)) if p["w"][i] > 1e-6}
        r_p = simulate_portfolio(w_p, rets, rf_monthly, leverage=1.0)
        st_p = portfolio_stats(r_p, rf_monthly)
        p["cagr"] = st_p["cagr"]

    # Empirical leverage curves (0.25x to 4.0x) showing actual CAGR vs arithmetic mean & volatility drag
    lev_grid = [round(0.25 + 0.125 * k, 3) for k in range(31)]  # 0.25x .. 4.0x
    lev_port_defs = {
        "trio": ("3-Asset Parity (SPY/IEF/GLD)", w_trio_unit),
        "tangency": ("Tangency Portfolio", w_tg),
        "p6040": ("60/40 (SPY/IEF)", w_6040),
        "aw": ("All-Weather", w_aw),
        "erc": ("Risk Parity 7-Asset", w_erc),
        "spy": ("S&P 500 (SPY)", w_spy),
    }
    lev_curves = {}
    for pkey, (pname, pw) in lev_port_defs.items():
        lev_curves[pkey] = {"name": pname, "spreads": {}}
        for sp_pct in [0.0, 3.0, 5.0]:
            pts = []
            for lv in lev_grid:
                r_lv = simulate_portfolio(pw, rets, rf_monthly, leverage=lv, borrow_spread_annual=sp_pct / 100.0)
                st_lv = portfolio_stats(r_lv, rf_monthly)
                pts.append({
                    "lev": lv,
                    "vol": round(st_lv["vol"] * 100, 2),
                    "mean": round(st_lv["ann_mean"] * 100, 2),
                    "cagr": round(st_lv["cagr"] * 100, 2),
                    "sharpe": round(st_lv["sharpe"], 2),
                    "max_dd": round(st_lv["max_dd"] * 100, 1),
                })
            lev_curves[pkey]["spreads"][str(int(sp_pct))] = pts

    # Monthly return slice for the Signal Equalizer visual (2007-07 to 2010-12: 42 months spanning GFC)
    eq_start, eq_end = "2007-07", "2010-12"
    eq_idx = [i for i, m in enumerate(months) if eq_start <= m <= eq_end]
    eq_slice = {
        "months": [months[i] for i in eq_idx],
        "rf": [round(rf_monthly[i] * 100, 3) for i in eq_idx],
        "SPY": [round(rets["SPY"][i] * 100, 2) for i in eq_idx],
        "IEF": [round(rets["IEF"][i] * 100, 2) for i in eq_idx],
        "GLD": [round(rets["GLD"][i] * 100, 2) for i in eq_idx],
        "vols": {
            "SPY": round(asset_stats["SPY"]["vol"] * 100, 1),
            "IEF": round(asset_stats["IEF"]["vol"] * 100, 1),
            "GLD": round(asset_stats["GLD"]["vol"] * 100, 1),
        },
        "parity_levs": {
            "SPY": round(trio_levs["SPY"], 2),
            "IEF": round(trio_levs["IEF"], 2),
            "GLD": round(trio_levs["GLD"], 2),
        },
        "scale_to_spy": round(trio_scale_to_spy, 3),
    }

    # 2008 Crash Autopsy time-series (Oct 2007 baseline = 0% through Dec 2009)
    c08_months = ["2007-10"] + [m for m in months if "2007-10" < m <= "2009-12"]
    def build_cum_pct(r_series):
        out = [0.0]
        w = 1.0
        for m in c08_months[1:]:
            idx = months.index(m)
            w *= (1.0 + r_series[idx])
            out.append(round((w - 1.0) * 100, 2))
        return out

    r_6040_series = simulate_portfolio(w_6040, rets, rf_monthly, leverage=1.0)
    crash_2008 = {
        "months": c08_months,
        "spy": build_cum_pct(rets["SPY"]),
        "ief": build_cum_pct(rets["IEF"]),
        "p6040": build_cum_pct(r_6040_series),
        "parity": build_cum_pct(r_trio_spy),
    }

    # Save JS data payload for interactive D3 charts
    ASSET_LABELS = {
        "SPY": "S&P 500",
        "QQQ": "US Large Growth (QQQ)",
        "VTV": "US Large Value (VTV)",
        "VBR": "US Small Value (VBR)",
        "EFA": "Intl Developed",
        "EEM": "Emerging Markets",
        "IEF": "7–10Y Treasuries",
        "TLT": "20Y+ Treasuries",
        "TIP": "TIPS",
        "GLD": "Gold",
        "DBC": "Commodities",
        "VNQ": "US REITs",
    }

    payload = {
        "window": {"start": months[0], "end": months[-1], "n_months": len(months), "rf_annual": round(rf_annual * 100, 2)},
        "months": [months[0]] + months,  # length matches curve
        "assets": [
            {
                "ticker": t,
                "label": ASSET_LABELS[t],
                "ret": round(asset_stats[t]["ann_mean"] * 100, 2),
                "cagr": round(asset_stats[t]["cagr"] * 100, 2),
                "vol": round(asset_stats[t]["vol"] * 100, 2),
                "sharpe": round(asset_stats[t]["sharpe"], 2),
                "max_dd": round(asset_stats[t]["max_dd"] * 100, 1),
            }
            for t in core_tickers
        ],
        "frontier": {
            "points": [
                {
                    "vol": round(p["vol"] * 100, 2),
                    "ret": round(p["ret"] * 100, 2),
                    "cagr": round(p["cagr"] * 100, 2),
                    "sharpe": round(p["sharpe"], 2),
                }
                for p in frontier["points"]
            ],
            "min_var": {
                "vol": round(mv["vol"] * 100, 2),
                "ret": round(mv["ret"] * 100, 2),
                "cagr": round(mv["cagr"] * 100, 2),
                "sharpe": round(mv["sharpe"], 2),
            },
            "tangency": {
                "vol": round(tg["vol"] * 100, 2),
                "ret": round(tg["ret"] * 100, 2),
                "cagr": round(portfolio_stats(simulate_portfolio(w_tg, rets, rf_monthly, 1.0), rf_monthly)["cagr"] * 100, 2),
                "sharpe": round(tg["sharpe"], 2),
                "weights": {core_tickers[i]: round(tg["w"][i] * 100, 1) for i in range(len(core_tickers)) if tg["w"][i] > 0.01},
            },
        },
        "lev_curves": lev_curves,
        "eq_slice": eq_slice,
        "crash_2008": crash_2008,
        "portfolios": port_results,
        "recent": recent_results,
        "cost_sweep": cost_sweep,
        "corr": {
            "tickers": corr_tickers,
            "matrix": [[round(x, 2) for x in row] for row in cmat],
        },
    }

    os.makedirs(os.path.dirname(OUT_JS), exist_ok=True)
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("// Generated by scripts/risk-parity/analyze.py\n")
        f.write("window.RP_DATA = ")
        json.dump(payload, f, separators=(",", ":"))
        f.write(";\n")
    print(f"\nWrote chart data to {OUT_JS}")


if __name__ == "__main__":
    main()
