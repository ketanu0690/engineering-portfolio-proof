# Split My App

[Watch the working demo](public/Split-My-App-Demo.mp4)

A notes-first trip expense splitter. Write what happened, then open **Split** to see the people, expenses, repayments and balances.

## Run the app

The project uses plain HTML, CSS and JavaScript with a Node.js server. It needs Node.js 22+ and has no npm dependencies.

```bash
node server.mjs
```

Open http://127.0.0.1:5178. Dictation uses the browser's speech recognition and microphone permission. The browser may use its own transcription service. The notes field is always editable.

To read a JPG, PNG or WebP receipt, install Tesseract OCR with the English language data and keep the app running on the local server. The server extracts visible text and suggests a total when it finds a clearly labelled total line. The person entering the note supplies the payer and tells the app who shares the expense. Receipt photos are processed in memory by the local server.

For a standalone copy of the notes and split views, run `node build.mjs` and open the generated `Split-My-App.html`. That file works directly in a browser. Receipt OCR needs the local server. The app saves notes locally in the browser and supports one draft per browser.

## Try the sample

1. Open **Notes** to see the five-person Goa trip.
2. Tap **Split**. The sample starts with ₹3,000 in shared expenses, a ₹400 personal souvenir, and a ₹100 transfer already made.
3. Tap the water entry under **Check these notes** to jump to its text. Add `, all five`.
4. Tap **Split** again. Shared expenses now total ₹3,250. Compare the suggested payments and select **Copy group summary**.

The text parser supports the patterns shown in the sample. It also accepts lines such as `Ketan, parking, ₹100, everyone`. Specify names in a **People** line. Assign each expense to everyone, a list of names, or mark it personal. Unclear and exact duplicate lines are held for review. Each item is calculated in paise, with any leftover paise allocated in participant order. Account-to-account payments are entered as notes such as `Meera sent ₹100 to Ketan`.

## Source files

- `public/index.html` contains the notes view, formatted split and receipt dialog.
- `public/styles.css` contains the mobile and desktop styles.
- `public/app.js` parses the notebook, computes balances and drives the interface.
- `server.mjs` serves the app and handles local OCR.
- `build.mjs` bundles the portable HTML.

The app calculates suggested settlements from the notebook. It has no payment connection, account system or live trip collaboration. The group summary is ready to paste into a chat.

The app code is MIT licensed. The artwork is included as a demo asset.

## Deploy on Vercel

Import this project with the included configuration. Set the Vercel root directory to the folder containing this README and `vercel.json`. The site serves `public/` and uses Tesseract.js in the browser for receipt images. The browser downloads OCR code and language data when the feature is used. Receipt images are processed on the device. The demo video is served at `/Split-My-App-Demo.mp4`. A synthetic receipt for checking OCR is provided as `test-receipt.png`.
