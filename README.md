## HOW TO SETUP please follow these steps

1. download all files.
2. visit chrome://extensions/
3. enable developer mode on chrome
4. press load unpacked
5. press the folder that you downloaded. make sure its unzipped.
6. visit https://www.roblox.com/trades?tab=Inbound -> must be logged in to trade items.
7. send any trade to someone and you can see how it works.
   
   
## Project goal

Build a Chrome extension that helps users evaluate Roblox limited-item trades by displaying item information and an estimated price trend alongside the trade window.


# mvp system diagram

```mermaid
flowchart TD
    A([Start: User opens a trade])
    B[Chrome Extension]
    C[Retrieve item data from Rolimon's]
    D[Trade calculation module compares item data]
    E[Prediction module estimates price direction]
    F[Display Results]

    A -->|Loads trade page| B
    B -->|Request item information| C
    C --> D
    D --> E
    E --> F
```


# eisenhower matrix
## MVP scope — urgent & important

- chrome extension that displays item information when you are in the trade window
- algorithim that evaluates past sales rap and historical sales to anticipate wheter an item will likely rise or fall
- display prediction alongside trade window

## Future plans / Schedule — important & not urgent

- machine learning to improve prediction accuracy
- suggested trading / counteroffer
- historical price graph or alert for potential value changes

not important & urgent (use a library)

- chrome extension api
- rolimons api to retrieve data
- chart js

not important & not urgent

- ui style
- automated trading scripting
- anything not related to trading limiteds


# Planned tech stack

- JavaScript for extension behavior and trade analysis.
- HTML and CSS for the results panel.
- Chrome Extensions API for browser integration.
- Rolimon's item data as a planned data source, subject to verifying access and available historical data.
- Chart.js for future historical price graphs.
