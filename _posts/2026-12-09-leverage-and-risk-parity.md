---
layout: post
title: "Leverage and risk parity"
subtitle: "True diversification requires leverage"
date: 2026-12-09
categories: finance
image: /assets/images/og/leverage-and-risk-parity.png
description: "Leverage is a risk modulator. Any asset's natural risk and return can be scaled by dialing leverage up or down."
---

<script defer src="https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js"></script>
<script defer src="/assets/js/risk-parity/data.js"></script>
<script defer src="/assets/js/risk-parity/shared.js"></script>

For decades, **60/40 stocks and bonds** has been the default diversified portfolio recommended by financial advisors and retirement planners.[^wellington]

[^wellington]: In 1928, Philadelphia accountant Walter Morgan launched the [Wellington Fund](https://en.wikipedia.org/wiki/Wellington_Management_Company) with $100,000 as America's first balanced mutual fund, blending stocks and bonds (~65/35).

    While stock-only funds were devastated in the [1929 crash](https://en.wikipedia.org/wiki/Wall_Street_crash_of_1929), Wellington survived the Great Depression intact. 

    Morgan later hired [Jack Bogle](https://en.wikipedia.org/wiki/John_C._Bogle), who brought the fund to Vanguard in 1974 and cemented ~60/40 as the standard retirement portfolio.

    Nearly a century later, Wellington alone manages [close to $120 billion](https://investor.vanguard.com/investment-products/mutual-funds/profile/vwelx), and more than $6 trillion sits in U.S. balanced and [target-date funds](https://www.morningstar.com/business/insights/research/target-date-fund-landscape) built on the same stock-and-bond template.

    60/40 remains the [default benchmark](https://workplace.vanguard.com/insights-and-research/report/how-america-saves-2026.html) across advisors and retirement plans.

Stocks and bonds are [uncorrelated](https://en.wikipedia.org/wiki/Correlation) — they tend to move independently, and typically bonds rally when stocks fall.

60% in stocks provides *long-term growth and compounding*, and 40% in high-grade bonds provides steady income and *dampens volatility during drawdowns*.

However, it does poorly on both fronts.

Consider the stock market drawdown during the [GFC](https://en.wikipedia.org/wiki/2008_financial_crisis). U.S. stocks fell around 55%, and even a seemingly safe 60/40 portfolio fell over 30%.

{% include risk-parity/crash-2008.svg %}

That's still a *lot* of volatility, far more than a typical investor can stomach.

> "If you can't handle it psychologically, then you really shouldn't own stocks, because you're going to buy and sell them at the wrong time." — [Warren Buffett](https://buffett.cnbc.com/)

Watching a drawdown erase a third of a net worth built over decades of hard work is a gut punch. Most people react badly to it.[^crashes]

Americans remain [skeptical of the stock market](https://news.gallup.com/poll/660161/stocks-fall-gold-rises-real-estate-best-investment.aspx) — they rank real estate (37%), gold (23%), and cash and bonds (18%) as better long-term investments than equities (16%).

[^crashes]: [Research on household finances](https://www.nber.org/papers/w14813) shows that people who live through major crashes often exit stocks and retreat to cash for decades — precisely when forward returns are highest.

    Volatility cuts both ways. Downside swings scare investors out at the bottom, while upside volatility acts like a bubble machine — pulling people in near the top and setting up the next protracted drawdown in a vicious cycle.

    Even [Sir Isaac Newton](https://en.wikipedia.org/wiki/South_Sea_Company), one of the smartest humans of his time, famously couldn't keep his head through wild market swings — buying back into the South Sea Bubble near the peak and losing over $3 million of today's dollars, later remarking, "I can calculate the motions of the heavenly bodies, but not the madness of the people."

Whole corners of [finance YouTube](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4428232) reinforce this sentiment, pitching savings accounts, real estate, or annuities as "safer" alternatives.

Ironically, equities have vastly outperformed every other major asset class over the long run. It's not even close.

{% include risk-parity/equities-vs-all.svg %}

There is no greater [wealth-generation machine](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html) available to ordinary people. Roughly 3 million Americans have more than a million dollars in their 401(k)s, built simply through consistent, automated payroll contributions.[^millionaires]

[^millionaires]: Fidelity alone counts a record [769,000 401(k) millionaires](https://finance.yahoo.com/economy/article/fidelity-769000-savers-have-1-million-or-more-in-their-401k-090000462.html) (Q2 2026) across roughly 24% of the U.S. retirement market by assets. Extrapolating across all providers gives a ballpark above 3 million.

Yet outside of employer-sponsored plans, most savers avoid the stock market altogether.[^scf] Newer [post-COVID entrants](https://www.finrafoundation.org/sites/finrafoundation/files/investing-2020-new-accounts-and-the-people-who-opened-them_1_0.pdf) treat it as a speculative casino of [stonks](https://en.wikipedia.org/wiki/Meme_stock) and [short-dated options](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4404704).

[^scf]: According to the Federal Reserve's [Survey of Consumer Finances](https://www.federalreserve.gov/econres/scfindex.htm) (2025), 56.2% of U.S. households own stocks in any form — almost all of it through retirement plans (54.9%).

    In regular taxable accounts, only 19.0% hold individual stocks directly and just 11.1% hold mutual funds or ETFs. Among middle-income households (40th–59.9th percentile), only 6.3% own a fund or ETF, and the 14.2% who hold individual stocks carry a median balance of just $4,000.

Meanwhile, even if you stick with 60/40 and endure the swings, you are [much worse off](#modal-sixty-forty) than simply holding stocks.


### The diversification misconception

Simply creating a portfolio of uncorrelated assets [does not mean you're diversified](https://www.panagora.com/assets/PanAgora-Risk-Parity-Portfolios-Efficient-Portfolios-Through-True-Diversification.pdf).

Diversification, as defined in [Modern Portfolio Theory](https://en.wikipedia.org/wiki/Modern_portfolio_theory), requires spreading capital across uncorrelated assets to *reduce* portfolio risk *without* giving up expected return. Owning uncorrelated assets is necessary, but not sufficient. 

> "It's not the fraction that you have in stocks versus bonds that stabilizes your risk. It's the amount of risk of that mix you have." <br/>— Robert Merton, Nobel laureate


A simple 60/40 portfolio does not lower risk as much as practically required, while still lowering your returns. The simple mathematical reason is the lack of [risk parity](https://en.wikipedia.org/wiki/Risk_parity).[^rp]

[^rp]: Edward Qian at PanAgora coined the term in his 2005 paper [*Risk Parity Portfolios*](https://www.panagora.com/assets/PanAgora-Risk-Parity-Portfolios-Efficient-Portfolios-Through-True-Diversification.pdf), proving that a capital-balanced 60/40 portfolio is over 90% concentrated in equity risk and takes roughly 90% of its drawdown losses from stocks.

    Risk parity allocates by risk rather than capital — sizing each asset class so it contributes an equal share of total portfolio risk.

{% include risk-parity/sixty-forty-math.svg %}

Even when stocks and bonds move in opposite directions, their relative impacts don't match: a **20%** drop in stocks (−12% to the portfolio) against a **5%** gain in bonds (+2%) still leaves 60/40 down **10%**.

Historically, stocks account for over 90% of a 60/40 portfolio's risk, making it practically a stock-only portfolio with worse performance.

### Getting to risk parity

Risk can neither be created nor destroyed; it can, however, be transformed with some financial engineering.

**Leverage is a risk modulator.** Any asset's natural risk and return can be scaled by dialing leverage up or down.

<div id="rp-modulator" class="rp-viz"></div>
<script defer src="/assets/js/risk-parity/modulator.js"></script>

*Turn the knob*

Returning to our earlier 60/40 example, simply increasing the leverage on the bond sleeve brings both assets to risk parity.

{% include risk-parity/parity-transform.svg %}

This seemingly simple trick *increases* expected return, while maintaining or *reducing* portfolio volatility.

<div id="rp-wave" class="rp-viz"></div>
<script defer src="/assets/js/risk-parity/wave.js"></script>

*An illustrative parity mix performs as well as simply holding stocks, with far less volatility*


### Bridgewater

[Ray Dalio](https://en.wikipedia.org/wiki/Ray_Dalio) built [Bridgewater](https://en.wikipedia.org/wiki/Bridgewater_Associates) around scaling this exact idea across many assets — what he calls [the Holy Grail of Investing](https://www.youtube.com/watch?v=Nu4lHaSh7D4).

> "If you can find 15 good, uncorrelated return streams, you can reduce your risk by about 80% without reducing your expected return." — Ray Dalio

Bridgewater's ["All Weather"](https://www.bridgewater.com/research-and-insights/the-all-weather-story) strategy manages a basket of uncorrelated assets held at parity through leverage.

> "Low-risk/low-return assets can be converted into high-risk/high-return assets… Investing in bonds, when risk-adjusted to stock-like risk, didn't require an investor to sacrifice return in the service of diversification." — *The All Weather Story*

Bridgewater's edge comes from scale and risk discipline. Using standard institutional futures, swaps, and repo,[^plumbing] the fund borrows near risk-free rates.

[^plumbing]: **Futures** let a fund control $100 of Treasury, stock, or commodity exposure by posting just $2–$10 as collateral. The remaining cash sits in T-bills, so the effective borrowing rate stays right near T-bills.

    **Swaps** cover assets without liquid futures (like inflation-linked bonds or emerging markets). A bank passes through the asset's return in exchange for a small fee just above the risk-free rate (often 0.1–0.3%).

    **Repo** lets a fund pledge Treasuries it already owns as collateral to borrow cash overnight at near-risk-free rates.

    Because these bets are uncorrelated, daily cash settlements tend to cancel out: when stocks drop and require cash, Treasuries or gold often rally and supply it.

Because those positions still rely on derivatives margin, the risk is unforgiving: when assets fall together in a crisis, lenders demand more collateral immediately — triggering a [margin call]({% post_url 2026-08-13-borrow-short-bet-long %}) that forces you to sell at the bottom and lock in permanent losses.

[Managing that risk](https://www.fsb.org/2024/12/liquidity-preparedness-for-margin-and-collateral-calls-final-report/) takes large cash buffers, tight risk limits, and continuous rebalancing.

### Making parity accessible

The merits of [parity portfolios](https://www.investopedia.com/terms/r/risk-parity.asp) are [well documented](#modal-backtest). If parity portfolios were as simple as [index funds]({% post_url 2026-10-19-the-way-of-the-index %}), they could pull more savers into the market outside locked, long-horizon accounts.

Lower-risk portfolios provide genuine liquidity — the optionality to enter and exit when needed without risking a forced sale near the bottom of a deep drawdown — which is what most average savers actually require.

With the [recent ETF explosion](https://etfgi.com/news/press-releases/2026/10/etfgi-reports-etfs-industry-us-breaks-full-year-net-inflow-record-156), a handful of buy-and-hold parity funds now exist, though they remain expensive and tax-inefficient.[^retail]

[^retail]: Futures-backed parity ETFs like ALLW (Bridgewater's All Weather ETF, 0.85% fee, ~1.8x), RPAR (0.52%, ~1.2x), and UPAR (0.68%, ~1.7x) bring institutional financing into a buy-and-hold wrapper, but charge steeper fees than plain index funds, distribute annual taxable income from cash collateral and futures gains, and lock you into their fixed basket.

Building one yourself is possible, but quite messy — rebalancing creates tax drag, shifting volatilities demand active risk management, and with no other way to source leverage, you're forced into margin positions with constant liquidation risk.

I'm optimistic that much of that operational complexity can be engineered away with smarter [agentic software](https://a16z.com/money-on-autopilot-the-future-of-ai-x-personal-finance/).[^agentic]

[^agentic]: As AI agents become superhuman in narrow, [verifiable domains](https://www.jasonwei.net/blog/asymmetry-of-verification-and-verifiers-law) like tax optimization, cash-flow modeling, and portfolio math, a single personal finance agent will replace the patchwork of specialists people hire today — financial planner, CPA, and wealth manager — probably better than 99% of professionals.

    It will work with you to forecast expenses, liquidity needs, and tax bills, then run your portfolio like a miniature Bridgewater desk: tracking shifting volatilities, harvesting tax losses as it rebalances, routing new cash to whichever sleeve has drifted below target, and trimming exposure when correlations spike.

Leverage remains the ultimate bottleneck.

As I've [argued before]({% post_url 2026-11-23-buffetts-leverage %}), the leverage menu available today is quite limited — almost everything is built for short-term trading. Options and leveraged ETFs are expensive and [erode value]({% post_url 2026-03-15-hidden-costs-leveraged-etfs %}) over time. Margin is cheaper, but it carries constant liquidation risk and requires active management. A parity portfolio needs cheap, passive leverage you can hold for years without worrying about margin calls.

There is untapped latent demand for long-term [durable leverage](https://chat.2factor.finance/durable-leverage.pdf) — and until everyday investors can access it, true diversification remains an institutional privilege.

---

**Further reading:**

- [Risk Parity Portfolios](https://www.panagora.com/assets/PanAgora-Risk-Parity-Portfolios-Efficient-Portfolios-Through-True-Diversification.pdf) — Edward Qian's 2005 paper that coined "risk parity" and proved 60/40 is over 90% equity risk.
- [Leverage Aversion and Risk Parity](https://www.aqr.com/-/media/AQR/Documents/Insights/Journal-Article/Leverage-Aversion-and-Risk-Parity.pdf) — Asness, Frazzini, and Pedersen's empirical case for risk parity across nearly a century of data and its link to leverage constraints.
- [The All Weather Story](https://www.bridgewater.com/research-and-insights/the-all-weather-story) — Bridgewater's account of building a portfolio balanced across growth and inflation regimes.
- [Depression Babies](https://www.nber.org/papers/w14813) — Malmendier and Nagel on how living through major market crashes permanently reduces household stock participation.

<dialog id="modal-sixty-forty" class="modal rp-fullscreen" aria-label="50-year U.S. Stocks vs. 60/40 comparison">
<div class="rp-modal-scroll">
<div class="rp-modal-inner" markdown="1">

### U.S. Stocks vs. 60/40

<div class="rp-modal-grid">
<div class="rp-modal-left" markdown="1">

Over fifty years (1975–2025, month-end returns), a monthly-rebalanced 60% U.S. stocks / 40% 10-year Treasuries mix trailed stocks by 2.1% a year — giving up 61% of ending wealth while still taking nearly a 30% drawdown.

| Portfolio (1975–2025) | CAGR | Vol | Sharpe | Max DD | $1 → |
|---|---:|---:|---:|---:|---:|
| **U.S. Stocks**  | **12.2%** | 15.4% | 0.56 | -50.3% | **$322.8** |
| **60/40**  | 10.1% | 9.9% | 0.60 | -28.6% | $125.2 |

</div>
<div class="rp-modal-right" markdown="1">

{% include risk-parity/spy-vs-6040.svg %}

</div>
</div>
</div>
</div>
</dialog>

<dialog id="modal-backtest" class="modal rp-fullscreen" aria-label="20-year risk parity backtest study">
<div class="rp-modal-scroll">
<div class="rp-modal-inner" markdown="1">

### Benchmarks vs. Risk Parity

<div class="rp-modal-grid">
<div class="rp-modal-left" markdown="1">

We combine three uncorrelated ETFs — U.S. stocks (SPY), 7–10Y Treasuries (IEF), and gold (GLD) — at risk parity over twenty years (2006–2026, month-end returns, funded at T-bill rates).

| Portfolio (2006–2026) | CAGR | Vol | Sharpe | Max DD | $1 → |
|---|---:|---:|---:|---:|---:|
| **Parity (high return)** | **11.6%** | **14.0%** | **0.74** | **-31.3%** | **$9.51** |
| **S&P 500** | 10.9% | 15.1% | 0.65 | -50.8% | $8.46 |
| **Parity (low vol)** | **8.3%** | **9.1%** | **0.74** | **-21.0%** | **$5.12** |
| **60/40** | 8.2% | 9.3% | 0.71 | -29.5% | $5.04 |

Even with just three passive ETFs, parity beats both benchmarks: outperforming 60/40 with lower volatility and nearly 30% less drawdown, and beating the S&P 500 with lower volatility and nearly 40% less drawdown.

</div>
<div class="rp-modal-right" markdown="1">

<div id="rp-portfolios" class="rp-viz"></div>
<script defer src="/assets/js/risk-parity/portfolios.js"></script>

</div>
</div>
</div>
</div>
</dialog>
