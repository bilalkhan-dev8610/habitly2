# Habitly

A daily habit tracker built with HTML, CSS and JavaScript for the CodGen frontend internship.

**Try it in 30 seconds.** Open Dashboard, select Pending and complete a habit. Watch today's bar and the completed count change. Select Done today, refresh the page and check that the habit is still completed. Tap a chart bar or focus it with Tab to see its date, count and percentage.

![Example weekly chart using sample data](docs/weekly-chart.svg)

*Illustrative chart with sample history. The app uses your saved habits.*

## Run locally

Open the project folder in VS Code and launch index.html with Live Server. Alternatively, run `python -m http.server 8000` from the project folder and open <http://localhost:8000>.

## How progress works

- Each card counts consecutive local calendar days. A habit completed yesterday keeps its streak while today is pending.
- Best streak is the longest current streak among the habits you still track.
- Each daily bar shows completed habits divided by the current number of habits. The weekly rate divides all completions in the seven-day window by seven times the current habit count.
- Filters affect the habit list. The summary and chart always cover all tracked habits.
- Habit history is saved in localStorage for this browser and site. The daily quote is cached for the local day and has a built-in fallback.

## Update your existing repository

Merge the four HTML pages, assets/js/habitly.js, assets/css/week3.css and the docs folder into your existing Habitly repository. If your Week 1 base stylesheet or README has custom edits, keep your stylesheet and merge the README sections you want. The Week 2 localStorage keys are retained.

After deploying, add the actual GitHub Pages URL at the top of this README. Open it in a private window, test Pending → Complete → refresh, and check the chart on a narrow phone screen. Capture the deployed chart for submission.
