# Pathfinder: Long COVID support navigator (prototype)

A small chatbot that helps people in Ontario living with Long COVID, and their caregivers, find work, income and legal supports. It only recommends resources from a short verified list, keeps answers short for people with fatigue and brain fog, and doesn't give legal or medical advice.

Built by Amaan Yousuf, with AI coding assistance, as a learning project. **Prototype only, not for real users.**

## How it works

```
Browser (index.html)  →  /api/chat (cloud function)  →  Gemini API
     chat screen            adds system prompt +            the LLM
                            verified resources,
                            keeps API key secret
```

| File | What it does |
|---|---|
| `index.html` | The chat screen people see. Sends the conversation to `/api/chat` and shows the reply. |
| `api/chat.js` | Runs in the cloud. Checks the input, adds the system prompt, calls the Gemini API with the secret key, returns the answer. |
| `lib/systemPrompt.js` | The bot's standing instructions: who it's talking to, what it may and may not say. |
| `lib/resources.js` | The verified list of programs and links. The bot may only recommend these. |
| `test/test.js` | Automated checks for the cloud function (no API key needed). |
| `test/local-server.js` | Runs the app on your own computer. |

## Put it online (about 20 minutes, free)

### 1. Get a free Gemini API key
1. Go to **aistudio.google.com** and sign in with a Google account.
2. Click **Get API key**, then **Create API key**.
3. Copy the key somewhere safe. Treat it like a password: never put it in the code or share it.

### 2. Put the code on GitHub
1. Make a free account at **github.com**.
2. Click **+** (top right), then **New repository**. Name it `longcovid-navigator`, keep it **Public**, and click **Create repository**.
3. Click **uploading an existing file**. Drag in everything inside the `longcovid-navigator` folder (the `api`, `lib` and `test` folders, `index.html`, `package.json`, `README.md`, `INTERVIEW-GUIDE.md`). Click **Commit changes**.

### 3. Deploy on Vercel
1. Go to **vercel.com** and sign up with your GitHub account.
2. Click **Add New…** → **Project**, then **Import** next to `longcovid-navigator`.
3. Open **Environment Variables** and add:
   - Name: `GEMINI_API_KEY`  Value: the key from step 1
4. Click **Deploy**. After about a minute you get a link like `longcovid-navigator.vercel.app`.
5. Open it and try a question.

If you get "The AI service returned an error", the model name may have changed. In Vercel, open **Settings → Environment Variables**, add `GEMINI_MODEL` with a current Flash model name from aistudio.google.com, then redeploy.

## Run it on your own computer (optional)

You need Node.js 18 or newer (nodejs.org).

```bash
npm test                                    # run the automated checks
MOCK=1 node test/local-server.js            # try the page with fake replies
GEMINI_API_KEY=your_key node test/local-server.js   # use the real model
```
Then open http://localhost:3000.

## Known limits
- The resource list is short and was checked in December 2026. Programs change.
- No memory between visits, no accounts, no data stored.
- Not reviewed by a lawyer or by people with lived experience. In a real project, that co-design step comes first.
