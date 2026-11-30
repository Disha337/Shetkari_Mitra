# शेतकरी मित्र (Shetkari Mitra)
### Marathi voice-first farming companion — Hackathon prototype

A mobile-friendly, Marathi-first farming companion built with React and Vite. It supports voice and typed interaction, a farm diary, rule-based crop information, and a weather-aware spraying helper.

**No API keys or backend required.** Diary entries are stored in the browser's `localStorage`, with a memory fallback and a visible note if persistent storage is unavailable.


## Features

- Marathi-first voice and typed interaction.
- Farm diary with confirmation before saving and recall of saved entries.
- Rule-based crop-question routing.
- Weather-aware spraying helper using Open-Meteo.
- Safe fallback responses when information is unavailable.
- Responsive interface for mobile browsers.

## Requirements

- Node.js and npm.
- Android Chrome and an internet connection for phone voice testing.
- Microphone permission for voice input.

## Live Demo
https://shetkari-mitra-seven.vercel.app/

## Run with Docker (one command)

```bash
docker compose up --build
```

Then open http://localhost:8080

- No API keys or environment variables are needed.
- To stop: press Ctrl + C, then run `docker compose down`.
- Status: Docker setup included; not yet tested on the author's machine.

Tested: `docker compose up --build` starts the app and shows the main screen at http://localhost:8080.


## Install and run (Without Docker)

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Tests and production build

```bash
npm test
npm run build
```

The current project test suite contains **144 tests**. The production build is generated in the `dist/` folder.

## Phone testing

For voice testing, use Android Chrome with microphone permission enabled. Speech recognition generally requires a secure context such as HTTPS or localhost.

Recommended approach: deploy the app to Vercel or Netlify and open its HTTPS URL on your phone.

For USB-connected Android testing, you can also use:

```bash
adb reverse tcp:5173 tcp:5173
```

Then open `http://localhost:5173` on the phone. This requires Android Debug Bridge (ADB), USB debugging, and a connected phone.

## Honest limitations

- Chrome speech recognition normally sends audio to Google's speech recognition service. It is **not offline** and availability varies by device and browser.
- Safari and Firefox speech recognition support may be unavailable; typed input remains available.
- A Marathi text-to-speech voice may not be installed on the device. The app may use a Hindi or default voice as a fallback.
- Weather data comes from Open-Meteo, which is free to use without an API key. The app reports unavailable weather when location access is denied, the device is offline, or the service fails. It does not invent forecasts.
- The parser is rule-based and keyword-driven, not an AI model. Unrecognised phrasing may result in a request to try again.

## Safety and agricultural guidance

Crop advice is a **sample knowledge base** in `src/lib/knowledge.js`. It is preliminary information, not a substitute for advice from a qualified agricultural expert.

- The app does not provide unverified pesticide doses, chemical recommendations, or spraying schedules.
- Farmers should consult their local Krishi Vigyan Kendra (KVK) or agriculture officer before acting on crop advice.
- A knowledgeable agricultural professional must review the knowledge base before real-world farmer use.

## Parser and knowledge-base coverage

- The parser recognises **8 crops** with supported inflections and Latin spellings, along with 6 activity types.
- Date handling includes आज, काल, परवा, N दिवसांपूर्वी, and day-plus-month formats.
- Supports ordinals, हो/नाही confirmation (with "no" taking priority), diary recall, weather intents, and crop-question intents.
- The searchable crop knowledge base contains **59 crops**, with Marathi, English, and Latin spellings and inflection handling.
- The agronomy data structure contains 17 fields per crop.

## Knowledge-base source status

- **Cotton:** Some source-backed values come from the ICAR-CICR document *Approved Package of Practices for Cotton: Maharashtra State* (2006–07). This source is old, and the app identifies the information as potentially outdated.
- **Other crops and agronomy fields:** Information is unavailable where a verified source-backed value has not been added. The app responds accordingly and refers users to a KVK or agriculture officer.
- **Pesticides:** There are no verified pesticide records. A chemical is shown only when registration, label dose, pre-harvest interval (PHI), safety information, and source are verified.
- **Weather thresholds:** Rain probability, wind, and heat thresholds in `src/lib/weather.js` are general caution cues selected by the developer, not thresholds validated against an agricultural source. Product labels and local agricultural guidance take precedence.
- Humidity is not used because the Open-Meteo parameter was not verified against current documentation.

Source and access details are maintained in:
- `src/crop/sources.js` (`SOURCE_DOCS`, `ACCESS_LOG`)
- `src/crop/agronomyData.js`
- `src/crop/pesticides.js`

## Project status

This is a hackathon prototype, not a validated agricultural advisory service. All information should be independently checked before being used to make farming decisions.