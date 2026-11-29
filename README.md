<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/ee542720-6e85-45e5-95cd-899573eb9172

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Add `GEMINI_API_KEY=your-key` to [.env.local](.env.local) in the project root (or set it in your environment). The server loads `.env.local` and `.env`; restart it after changing the key.
3. Run the app:
   `npm run dev`

## Deploy to Render

Create a Blueprint from this GitHub repository. Render reads `render.yaml` to
build and run the Node service. Add a freshly rotated `GEMINI_API_KEY` in
Render's environment settings to enable live AI responses; never commit the
key to the repository.
