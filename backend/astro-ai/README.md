# Astro AI Cloudflare Worker

The Worker handles AI inference, member verification, research-policy enforcement, web search, ASTRO archive retrieval, and chat APIs. Browser file engines are loaded lazily by `programs/astro-ai/index.html`; no local Docker, Tika daemon, or LibreOffice service is required for the normal member workflow.

## Deploy

```bash
npm install
npx wrangler login
npx wrangler deploy
```

After deployment, set the returned Worker URL in `programs/astro-ai/index.html` as `API_BASE` and commit the updated HTML to GitHub Pages.

## Optional secrets

```bash
npx wrangler secret put TAVILY_API_KEY
npx wrangler secret put GOOGLE_AI_API_KEY
npx wrangler secret put OPENROUTER_API_KEY
```

Never put provider keys in public HTML/JavaScript or commit them to GitHub. Cloudflare manages these as Worker secrets. External free tiers and Workers AI daily allocations still apply.

## Browser file engines

The frontend lazy-loads PDF.js, Mammoth, SheetJS, Papa Parse, JSZip, Tesseract.js, PptxGenJS, html2pdf.js, Three.js, Dxf-Parser, SQL.js, Hyparquet, and ExifR from pinned CDN URLs. Pyodide runs in a browser module Worker. Video representative frames are extracted using the browser video decoder and Canvas. The frontend routes supported formats to the appropriate parser before sending extracted content to the AI model.

This is not a universal parser for every proprietary format. For example, legacy DOC/PPT, full DWG/SolidWorks projects, full Parquet scans, and some binary scientific formats are unsupported or metadata-only. See `ASTRO-AI-CAPABILITIES.md` for the exact scope.

The research-policy endpoint permits writes only when the authenticated Firebase identity is in `config/owners.emails`. The full Firestore Rules file is provided separately as `FIREBASE-FIRESTORE-RULES-COMPLETE.txt`.
