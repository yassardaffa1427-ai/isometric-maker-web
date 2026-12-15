# Isometric Icon Maker

Create, customize, and export minimalist 30° isometric vector icons with a single prompt using your own API key (BYOK).

## Features
- **Prompt to Isometric SVG**: Powered by the `isometric-icon-maker` skill specification and a client-side 30° isometric geometry renderer.
- **Bring Your Own Key (BYOK)**: Supports Gemini (`Gemini 4 hydrogen`, `Gemini 4 neon`, `Gemini 4 carbon`, `Gemini 3.8 Flash`, `Gemini 3.5 Flash Lite`), OpenAI (`GPT-4o`, `GPT-4o mini`), and OpenRouter (`Claude 3.5 Sonnet`). Keys are stored locally in your browser's `localStorage`.
- **Reference Image Support**: Attach a reference image via the `+` button to auto-suggest a prompt and guide generation multimodally.
- **Real-time Customization**: Adjust size, padding, stroke color, and fill color live without re-calling the API.
- **Multiple Export Formats**: Copy as **SVG**, **PNG 512px**, or die-cut **Sticker**.

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
