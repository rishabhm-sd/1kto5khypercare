# 1K-5K Hypercare Tracker

Static site mirroring the 1K-5K Hypercare Tracker Google Sheet.

- Pages: Summary, All Sellers, and one page per GL bucket (GL pages show only the columns not already on All Sellers, plus Comments/Bucket).
- Data lives in `data/*.json` and is overwritten every morning by the sheet's Apps Script (`HC Tools → Publish website`, also part of the 10 AM daily run).
- Don't edit `data/` by hand — the next publish replaces it.
