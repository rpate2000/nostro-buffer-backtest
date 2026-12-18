# Morning Buffer · nostro prefunding backtest

[Open the interactive demo](https://rydham-ops-dec18.vercel.app/nostro-buffer-backtest/)

**Decision:** Should a treasury team set daily prefunding by weekday or use a pooled historical buffer? The weekday 90th-percentile forecast had lower holdout pinball loss (**363.31 vs 379.33 units**), but **671 of 6,000 account-days breached it**, versus 596 with the pooled buffer. Keep the pooled baseline if strict 90% coverage is the priority; test stronger tail buffers on fresh data before switching.

![Peak draw clock for the baseline backtest; exact interval counts are available in the demo](preview.svg)

## Primary analytical artifact

[Executed audit](audit.json) · [Python study and reproducible generator](study.py) · [Interactive preview source](docs/index.html)

```sh
python -m pip install numpy
python study.py
node test.cjs
python -m http.server 8000 --directory docs
```

Open http://localhost:8000/. Node tests do not require third-party packages.

## Data and method

The synthetic posting panel uses seed **211**, 100 accounts, 300 business days, and 200 ordered observation buckets per account-day: **6,000,000 distinct posting facts**, keyed by `(day, account, bucket)`. Amounts are signed integer units. The generator streams one day at a time and audits the fact count, matrix shape and non-flat outcome. Account-specific risk levels, early outflow versus late receipt bias, stronger Friday outflows and occasional lump transfers make the modeled draw nonstationary within a day. Per account-day, the realized funding need is the maximum shortfall below zero on cumulative net postings, floored at zero. Peak bucket is the first occurrence of that draw.

Train on days 0–239 and test on days 240–299. Estimate an account-specific quantile pooled across training days, and compare against separate weekday quantiles, rounded up to integer funding. Pinball loss is asymmetric (0.9 × underprediction or 0.1 × overprediction). Holdout selection never determines the quantile. The browser loads only **6,000 holdout summaries**, not the complete posting panel, and exposes conditional quantiles of 75%, 90%, 95%, and 99%. Peak clock spokes show breaches by the time of peak draw, not the first breach time.

## Validated behavior

The default policy prefunds **36,456,552 units summed over account-days**; **732,195 units of cumulative peak deficits** remain uncovered. The Node harness checks **288 combined scenarios** for exact row selection, metrics, and bin totals plus empty state and percentile monotonicity. In the demo, vary weekday and account scope independently from percentile, multiplier, and extra reserve. The CSV exports the current scenario over the same scoped holdout rows.

## Skills and evidence

| Skill | Working evidence |
|---|---|
| Python / NumPy simulation | `study.py`: streaming 6M facts, longitudinal aggregation |
| Forecast evaluation | `study.py`, `audit.json`: holdout design, pinball loss and realized breach tradeoff |
| Treasury controls | `docs/model.js`: scenario funding policy, deficit and peak time |
| Dashboard and testing | `docs/ui.js`, `test.cjs`: explanatory change panel, evidence export and reconciliation |

## Limits

This is a synthetic portfolio experiment, not an operational model or a claim about employer data. It assumes no starting balance beyond the proposed prefunding, no intraday replenishment or transfers across accounts, no calendars beyond recurring weekdays, and no actionable credit-line or currency conversion model. Expected quantile coverage need not equal realized holdout coverage. Conditional estimates use fewer training points per account; the 99th percentile is especially sensitive to individual days.

## Dashboard redesign

An analytical atlas puts the clock and coverage evidence first. Select an interval on the SVG or by keyboard using the adjacent controls; use the scenario rail to compare like-for-like funding coverage.

[Open the redesigned dashboard](https://rydham-ops-dec18.vercel.app/nostro-buffer-backtest/) · [Design notes](docs/design-notes.md)
