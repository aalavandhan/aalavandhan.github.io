---
layout: post
title: "What are you up to?"
subtitle: "Same old, same old"
date: 2026-12-29
categories: finance
image: /assets/images/og/what-are-you-up-to.png
description: "When I run into old friends after years, they're always perplexed when I tell them I've been working on basically the same thing for close to a decade."
---

When I run into old friends after years, they normally ask what I'm working on — and they're always perplexed when I tell them it's been basically the same thing for close to a decade.

More so now, when technology feels like it's changing daily, and everyone is obsessed with "[power laws](https://www.cfr.org/book/power-law)" and "[rates of change](https://lifeboat.com/ex/law.of.accelerating.returns)."

The universe is fractally complex.[^fractal] You can spend your life traveling every continent, exploring landscapes, or meeting all kinds of people... or you could simply go to your backyard every day and stare intently into a handful of dirt. Both will reveal unending richness and complexity.

[^fractal]: Reality is organized in nested layers — broad organizing principles at the top, and endless granular detail all the way down.

    That's why AI [pretraining scaling laws](https://arxiv.org/abs/2001.08361) work, as explained by [Asher Spector](https://www.youtube.com/watch?v=IMz8Y8AfAt8) in a recent podcast.

    Each order of magnitude in data, parameters, and compute lets a model resolve the next finer layer of that fractal, so performance keeps improving smoothly instead of hitting a wall.

<div id="fractal-coastline" style="width:100%;aspect-ratio:16/9;margin:40px 0;border:1px solid var(--ui-border);border-radius:4px;overflow:hidden;"></div>
<script type="module" src="/assets/js/what-are-you-up-to/coastline.js"></script>

As Professor [Terence Tao](https://lexfridman.com/terence-tao/) describes, with the hardest open problems, you don't know whether there is an answer — often you don't even know what questions to ask.

So you try anyway, sometimes knowing very well the question is unanswerable.

In trying, you build understanding. You find [subproblems or generalizations](https://terrytao.wordpress.com/career-advice/) that have solutions, get a sense of the fundamental limits you're up against, and [open up new disciplines](https://arxiv.org/abs/math/0702396) and areas of exploration. And sometimes, when you're lucky, other breakthroughs arrive just in time to help you move forward.

For centuries, hobbyist inventors and scientists have chased [perpetual motion](https://en.wikipedia.org/wiki/Perpetual_motion) — a machine that runs forever without an external source of energy.

Perpetual motion machines are impossible — they break the laws of physics. Yet people keep trying to design one, and trying to build one is still, I'd argue, a worthwhile endeavor. Along the way, you might invent useful machines or discover new science — things like [solar sails](https://en.wikipedia.org/wiki/Solar_sail) or [room-temperature superconductors](https://en.wikipedia.org/wiki/Room-temperature_superconductor).

{% include what-are-you-up-to/solar-sail.svg %}

Much like perpetual motion, countless people over thousands of years have attempted "[financial alchemy](https://en.wikipedia.org/wiki/Alchemy)": creating an *ideal money*, one with perpetual stability.

It's a deceptively hard, timeless problem. As far back as 350 BC, Aristotle warned that money exists *"not by nature but by law, and it is in our power to change it and make it useless."*

[Isaac Newton](https://en.wikipedia.org/wiki/Isaac_Newton%27s_occult_studies) spent decades hunting the Philosopher's Stone to turn base metals into gold — trying to create value out of nothing. He nearly lost his mind to mercury poisoning in the process.

Nobel laureate [John Nash](https://en.wikipedia.org/wiki/John_Forbes_Nash_Jr.) spent his final decades lecturing on *Ideal Money* — currency anchored to an objective index rather than *"arbitrarily depreciated by the authorities that control its supply."* [Friedrich Hayek](https://en.wikipedia.org/wiki/The_Denationalisation_of_Money) went further, arguing we must *"by some sly or roundabout way introduce something they can't stop."*

[Cypherpunks](https://en.wikipedia.org/wiki/Cypherpunk) attacked the same problem from computer science, culminating in the creation of [Bitcoin](https://bitcoin.org/bitcoin.pdf). Each line of inquiry made useful advancements, yet the problem remained open.

<blockquote class="callout">
  <p class="how-label">{% include icons/question.svg %}Problem</p>
  <p>Can we create an asset that holds its value across time, resists inflation, and requires no central authority?</p>
</blockquote>

I stumbled onto this — and possibly even the solution — largely by chance.

***

Precious metals, specifically gold, have served as stores of value for thousands of years. Gold's long-run stability[^golden-constant] comes from a tamper-proof supply — bound by physical limits, beyond political control.

{% include what-are-you-up-to/gold-purchasing-power.svg %}

[^golden-constant]: Empirically, gold's purchasing power has held up remarkably well over centuries, even as it swings wildly over years. 
    
    Roy Jastram's *The Golden Constant* (1977) tracked English prices from 1560 to 1976 and found an ounce of gold bought roughly the same basket of goods 400 years later. 

    In [*The Golden Dilemma*](https://www.nber.org/papers/w18706) (2013), Claude Erb and Campbell Harvey famously noted that a Roman centurion's annual pay in gold (~38.6 oz) closely matches a modern U.S. Army captain's salary two millennia later — while over 10-year horizons, gold's volatility rivals the S&P 500.

Yet gold-backed currencies have repeatedly failed — most famously the [Bretton Woods](https://en.wikipedia.org/wiki/Bretton_Woods_system) U.S. dollar, when [Nixon suspended redeemability](https://en.wikipedia.org/wiki/Nixon_shock) in 1971 amid a run on gold. The problem is that gold's supply is inelastic: new supply only enters circulation through mining, and once in circulation it can't be reduced. Unable to respond to demand shocks, it stays volatile in the short term.

{% include video-embed.html id="Ff3XJZN9Feo" title="Nixon suspends dollar convertibility into gold (1971)" %}

[Bitcoin](https://bitcoin.org/bitcoin.pdf) demonstrated that we could have peer-to-peer transactions without intermediaries and true digital scarcity — [digital gold](https://en.wikipedia.org/wiki/Digital_Gold), [arguably better](https://vijayboyapati.medium.com/the-bullish-case-for-bitcoin-6ecc8bdecc1) than physical gold. But it inherits the same inelastic supply. What it unlocked, though, was the programmability of money — where supply is governed by immutable code rather than a central party.

So we can narrow the problem: keep those characteristics of hard assets, and try to "solve" near-term volatility.

The fundamental limit you run up against is conservation of risk (or volatility): you can't make volatility disappear — it always shows up elsewhere. Approaches that tried to [hide or obscure it](https://thinking.farm/essays/2021-01-17-beware-the-coupon-clipper/) [all failed](#modal-hide-vol) — most infamously [Terra/Luna](https://en.wikipedia.org/wiki/Terra_(blockchain)), wiping out $40B in possibly the largest bank run in history.

<dialog id="modal-hide-vol" class="modal" aria-label="A brief history of hiding volatility">
<style>
  #modal-hide-vol { width: min(640px, 92vw); padding: 28px 30px 24px; }
  #modal-hide-vol .hv-body { max-height: 78vh; overflow-y: auto; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: var(--page-text); }
  #modal-hide-vol .hv-body h3 { margin: 0 0 8px; font-size: 18px; font-weight: 600; line-height: 1.3; letter-spacing: -0.01em; }
  #modal-hide-vol .hv-body > p { margin: 0 0 18px; font-size: 14.5px; line-height: 1.55; color: var(--page-muted); }
  #modal-hide-vol .hv-list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--table-border); }
  #modal-hide-vol .hv-list li { margin: 0; padding: 11px 0; border-bottom: 1px solid var(--table-border); font-size: 14px; line-height: 1.55; }
  #modal-hide-vol .hv-list li:last-child { border-bottom: 0; padding-bottom: 0; }
  #modal-hide-vol .hv-list strong { font-weight: 600; color: var(--page-text-strong); }
</style>
<div class="hv-body" markdown="1">

### A brief history of hiding volatility

Suppressing or disguising volatility never eliminates it — it just converts continuous, visible swings into hidden, discontinuous tail risk.

- **Currency pegs** ([Black Wednesday, 1992](https://en.wikipedia.org/wiki/Black_Wednesday); [Asian Financial Crisis, 1997](https://en.wikipedia.org/wiki/1997_Asian_financial_crisis); [Swiss Franc shock, 2015](https://en.wikipedia.org/wiki/Swiss_franc#2015_removal_of_the_euro_cap)) — Central banks suppressed daily FX swings for years until reserves ran out and the peg snapped overnight.
- **2008 "AAA" subprime CDOs** — Slicing risky mortgages into senior tranches hid correlated tail risk behind rating-agency labels until housing fell nationwide.
- **Portfolio insurance** ([Black Monday, 1987](https://en.wikipedia.org/wiki/Black_Monday_(1987))) — Dynamic hedging promised to cap equity downside; everyone selling into a drop turned a routine dip into a 22% single-day crash.
- **Short-vol & convergence trades** ([LTCM, 1998](https://en.wikipedia.org/wiki/Long-Term_Capital_Management); [Volmageddon / XIV, 2018](https://en.wikipedia.org/wiki/Volmageddon)) — Smooth returns for years before a single regime shift wiped out 90%+ in days.
- **Accounting / "volatility laundering"** ([Silicon Valley Bank, 2023](https://en.wikipedia.org/wiki/Collapse_of_Silicon_Valley_Bank)) — Hold-to-maturity accounting hid duration losses on paper right up until depositors demanded cash.
- **Endogenous stablecoins** (NuBits, Basis Cash, Empty Set Dollar, Iron Finance, [Terra/Luna, 2022](https://en.wikipedia.org/wiki/Terra_(blockchain))) — Held a $1 peg with coupons or sister tokens, deferring volatility on the way up and collapsing in reflexive death spirals on the way down.
{: .hv-list}

</div>
</dialog>

Market demand for an asset can go up or down, and that's [outside anyone's control](https://vitalik.eth.limo/general/2022/05/25/stable.html). What we *can* do is reorganize volatility and move it around. You can create an asset that stays stable — as long as someone else is *willing* to hold the volatility.

Take Bitcoin and split it into two derivatives — one with no volatility, and one with magnified volatility using leverage. This isn't magic; it's [basic financial engineering](https://en.wikipedia.org/wiki/Put%E2%80%93call_parity).

{% include what-are-you-up-to/volatility-split.svg %}

Every unit of stability needs a corresponding unit of leverage on the other side. You get perpetual stability — *if* someone is willing to hold the leveraged side *forever*.

<blockquote class="callout">
  <p class="how-label">{% include icons/question.svg %}Reframed Problem</p>
  <p>Can we deliver a leveraged asset that someone can hold forever?</p>
</blockquote>

The demand for leverage, however, is fleeting. Markets cycle through booms and busts: periods when people are risk-seeking, followed by periods when they're risk-averse.

But is that the fundamental nature of markets — or is it a problem with how leverage is built?

Look at what's actually available today. [Margin loans]({% post_url 2026-08-13-borrow-short-bet-long %}) expose holders to liquidation in drawdowns, and [embedded leverage products]({% post_url 2026-03-15-hidden-costs-leveraged-etfs %}) carry high financing costs and high multiples that erode returns over time. Today's leverage is designed to be traded, not held.

Leverage becomes [*durable*](https://chat.2factor.finance/durable-leverage.pdf) when an asset's long-run drift dominates its drag — the sum of financing costs and compounding penalties.

The [Kelly criterion](https://en.wikipedia.org/wiki/Kelly_criterion) tells us that for assets with positive long-run drift, the growth-maximizing multiple is typically modest.[^kelly] Pair that with [cheaper, non-callable financing]({% post_url 2026-11-23-buffetts-leverage %}), and in principle, long-term holdable leverage *does* exist!

{% include what-are-you-up-to/kelly-curve.svg %}

Which means you can have perpetual stability — as much of it as the market will support in [long-term leverage](https://2factor.finance/). And it seems like that market is [quite big](https://capitalgains.thediff.co/p/leverageconstraint).

Durable leverage is the solution to ideal money.

***

**Further reading:**

- [Durable Leverage](https://chat.2factor.finance/durable-leverage.pdf) — on buy-and-hold leverage ([appendix](https://chat.2factor.finance/durable-leverage-appendix.pdf)).
- [What is good mathematics?](https://arxiv.org/abs/math/0702396) — on chasing hard problems.
- [The Golden Dilemma](https://www.nber.org/papers/w18706) — on gold's long-run stability and short-term volatility.
- [Two Thought Experiments to Evaluate Automated Stablecoins](https://vitalik.eth.limo/general/2022/05/25/stable.html) — on conservation of volatility.

[^kelly]: Formulated by John Kelly at Bell Labs in 1956 (originally for sizing bets over noisy communication channels) and brought into finance by Robert Merton and Edward Thorp.

    The core intuition is that compounding is asymmetric: a 50% loss takes a 100% gain just to get back to even. Because losses hurt more than equal gains help, adding leverage increases long-run compound growth up to a peak (<em>L*</em>), and then hurts it — even on a winning asset. Push past twice the optimum (<em>2 L*</em>), and compounding turns negative.

    In practice, because future drift and volatility are never known with certainty, most practitioners target half-Kelly (<em>½ L*</em>), which captures 75% of the maximum growth while cutting volatility in half.


