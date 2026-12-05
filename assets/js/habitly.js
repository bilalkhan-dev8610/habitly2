"use strict";

const habitsKey = "habitly.week2.habits";
const quoteKey = "habitly.week2.quote";
const byId = id => document.getElementById(id);

// Calendar arithmetic stays in local time, including across DST changes.
function dayKey(date = new Date()) {
    const pad = n => String(n).padStart(2, "0");
    return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
}
function daysAgo(count, start = new Date()) {
    const day = new Date(start);
    day.setDate(day.getDate() - count);
    return dayKey(day);
}
const starters = [
    ["Drink Water", "💧", "Stay hydrated and feel energetic."],
    ["Read Books", "📚", "Read at least 20 pages every day."],
    ["Daily Exercise", "🏃", "Move your body and stay active."],
    ["Meditation", "🧘", "Give your mind some peaceful time."],
    ["Wake Up Early", "🌅", "Start your morning with positive energy."]
];
function readHabits() {
    const stored = localStorage.getItem(habitsKey);
    if (stored !== null) return JSON.parse(stored);
    const habits = starters.map(([name, icon, description], i) => ({
        id: String(i), name, icon, description, created: dayKey(), dates: []
    }));
    localStorage.setItem(habitsKey, JSON.stringify(habits));
    return habits;
}
function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}
function calculateStreak(completedDates, now = new Date()) {
    const completed = new Set(completedDates);
    let offset = completed.has(dayKey(now)) ? 0 : 1;
    let streak = 0;
    while (completed.has(daysAgo(offset, now))) {
        streak++;
        offset++;
    }
    return streak;
}
function habitCard(habit, now) {
    const card = element("article", "habit-card", "");
    card.dataset.id = habit.id;
    const top = element("div", "habit-card-top", "");
    const streak = calculateStreak(habit.dates, now);
    top.append(element("span", "habit-icon", habit.icon),
        element("span", "streak-badge", "🔥 " + streak + (streak === 1 ? " day" : " days")));
    card.append(top, element("h3", "", habit.name));
    if (habit.description) card.append(element("p", "", habit.description));
    const actions = element("div", "habit-actions", "");
    const done = habit.dates.includes(dayKey(now));
    const toggle = element("button", "complete-button", done ? "✓ Completed" : "Complete");
    toggle.dataset.action = "toggle";
    toggle.setAttribute("aria-pressed", String(done));
    toggle.setAttribute("aria-label", (done ? "Undo completion of " : "Complete ") + habit.name);
    const remove = element("button", "delete-button", "Delete");
    remove.dataset.action = "delete";
    remove.setAttribute("aria-label", "Delete " + habit.name);
    actions.append(toggle, remove);
    card.append(actions);
    return card;
}
function percentage(count, total) {
    return total ? Math.round(100 * count / total) : 0;
}
function weeklyTotals(habits, now) {
    return Array.from({length: 7}, (_, index) => {
        const key = daysAgo(6 - index, now);
        const count = habits.filter(habit => habit.dates.includes(key)).length;
        return {key, count, percent: percentage(count, habits.length)};
    });
}
let selectedChartDay = "";
function renderChart(week, total) {
    const dateLabel = (key, options) =>
        new Date(key + "T12:00:00").toLocaleDateString("en-GB", options);
    const rangeOptions = {day: "numeric", month: "short"};
    byId("chart-range").textContent = dateLabel(week[0].key, rangeOptions) + " – " +
        dateLabel(week[6].key, rangeOptions);
    const bars = week.map(({key, count, percent}, index) => {
        const today = index === 6;
        const column = element("li", today ? "chart-day is-today" : "chart-day", "");
        const weekday = dateLabel(key, {weekday: "short"});
        const button = element("button", "chart-button", "");
        button.type = "button";
        button.dataset.day = key;
        const fullDate = dateLabel(key, {weekday: "long", month: "short", day: "numeric"});
        const detail = fullDate + " · " + count + " of " + total + " habits completed (" + percent + "%)";
        button.setAttribute("aria-label", detail);
        function selectDay() {
            selectedChartDay = key;
            byId("chart-detail").textContent = detail;
            for (const item of byId("chart-bars").querySelectorAll("button")) {
                item.setAttribute("aria-pressed", String(item.dataset.day === key));
            }
        }
        button.addEventListener("focus", selectDay);
        button.addEventListener("click", selectDay);
        const track = element("span", "bar-track", "");
        const fill = element("span", "bar-fill", "");
        fill.style.height = percent + "%";
        track.append(fill);
        button.append(element("strong", "bar-value", percent + "%"), track,
            element("span", "bar-label", weekday));
        if (today) button.append(element("small", "today-label", "Today"));
        column.append(button);
        return column;
    });
    const chart = byId("chart-bars");
    const hadFocus = chart.contains(document.activeElement);
    chart.replaceChildren(...bars);
    const selection = chart.querySelector('[data-day="' + selectedChartDay + '"]') || bars[6].firstChild;
    selection.click();
    if (hadFocus) selection.focus();
}
let selectedFilter = "all";
function renderList(habits, now) {
    const today = dayKey(now);
    const visible = habits.filter(habit => selectedFilter === "all" ||
        habit.dates.includes(today) === (selectedFilter === "done"));
    const list = byId("habit-list");
    list.replaceChildren(...visible.map(habit => habitCard(habit, now)));
    if (!visible.length) {
        const message = !habits.length ? "Add your first habit above to start tracking." :
            selectedFilter === "done" ? "No habits completed today yet." : "All caught up for today.";
        const empty = element("div", "empty-habits", "");
        const action = element("button", "empty-action", !habits.length ? "Add your first habit" :
            selectedFilter === "done" ? "View pending habits" : "View all habits");
        action.type = "button";
        action.addEventListener("click", () => {
            if (!habits.length) return byId("habit-name").focus();
            const filter = selectedFilter === "done" ? "pending" : "all";
            const control = byId("habit-filters").querySelector('[data-filter="' + filter + '"]');
            control.click();
            control.focus();
        });
        empty.append(element("p", "", message), action);
        list.append(empty);
    }
    for (const button of byId("habit-filters").querySelectorAll("button")) {
        button.setAttribute("aria-pressed", String(button.dataset.filter === selectedFilter));
    }
}
function render(habits) {
    const now = new Date();
    if (byId("today")) byId("today").textContent = now.toLocaleDateString("en-IN", {dateStyle: "full"});
    if (byId("habit-list")) renderList(habits, now);
    if (!byId("done")) return;
    const week = weeklyTotals(habits, now);
    byId("done").textContent = week[6].count + "/" + habits.length;
    const best = habits.reduce((n, habit) => Math.max(n, calculateStreak(habit.dates, now)), 0);
    byId("best").textContent = best + (best === 1 ? " day" : " days");
    const completed = week.reduce((n, day) => n + day.count, 0);
    byId("rate").textContent = percentage(completed, 7 * habits.length) + "%";
    renderChart(week, habits.length);
}
byId("habit-filters")?.addEventListener("click", event => {
    const button = event.target.closest("button[data-filter]");
    if (!button) return;
    selectedFilter = button.dataset.filter;
    refresh();
});
function changeHabits(edit, message) {
    try {
        const habits = readHabits();
        edit(habits);
        localStorage.setItem(habitsKey, JSON.stringify(habits));
        render(habits);
        byId("habit-status").textContent = message;
        return true;
    } catch {
        byId("habit-status").textContent = "Could not save. Check your browser’s site storage and try again.";
        return false;
    }
}
byId("add-habit")?.addEventListener("submit", event => {
    event.preventDefault();
    const input = byId("habit-name");
    const name = input.value.trim();
    if (!name) {
        byId("habit-status").textContent = "Enter a habit name.";
        input.focus();
        return;
    }
    if (changeHabits(habits => habits.push({
        id: Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, "0")).join(""), name, icon: "🌱", description: "", created: dayKey(), dates: []
    }), name + (selectedFilter === "done" ? " added to Pending." : " added."))) input.value = "";
    input.focus();
});
byId("habit-list")?.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const card = button.closest("article");
    const id = card.dataset.id;
    const name = card.querySelector("h3").textContent;
    if (button.dataset.action === "delete") {
        if (!confirm("Delete “" + name + "” and its completion history?")) return;
        changeHabits(habits => {
            const index = habits.findIndex(h => h.id === id);
            if (index >= 0) habits.splice(index, 1);
        }, name + " deleted.");
        byId("habit-name").focus();
    } else {
        changeHabits(habits => {
            const habit = habits.find(h => h.id === id);
            if (!habit) return;
            const day = dayKey();
            habit.dates = habit.dates.includes(day) ? habit.dates.filter(d => d !== day) : [...habit.dates, day];
        }, name + (button.getAttribute("aria-pressed") === "true" ? " moved to Pending." : " completed today."));
        const remaining = byId("habit-list").querySelector('[data-id="' + CSS.escape(id) + '"] .complete-button');
        (remaining || byId("habit-filters").querySelector('[aria-pressed="true"]')).focus();
    }
});
async function dailyQuote(day) {
    if (!byId("quote")) return;
    function show(quote, author) {
        byId("quote").textContent = quote;
        byId("author").textContent = author;
    }
    show("Small steps every day lead to big changes.", "Habitly");
    try {
        const cached = JSON.parse(localStorage.getItem(quoteKey));
        if (cached?.day === day && cached.quote && cached.author) {
            show(cached.quote, cached.author);
            return;
        }
        const response = await fetch("https://dummyjson.com/quotes/random", {cache: "no-store"});
        if (!response.ok) return;
        const {quote, author} = await response.json();
        if (day !== dayKey() || typeof quote !== "string" || !quote.trim() || typeof author !== "string" || !author.trim()) return;
        show(quote, author);
        localStorage.setItem(quoteKey, JSON.stringify({day, quote, author}));
    } catch {
        // The built-in quote stays visible when the service is unavailable.
    }
}
let displayedDay = "";
function refresh() {
    if (!byId("habit-list") && !byId("done")) return;
    try {
        render(readHabits());
    } catch {
        const status = byId("habit-status") || document.querySelector(".stats-section");
        status.textContent = "Cannot load habits. Check your browser’s site storage and reload.";
    }
    if (displayedDay !== dayKey()) {
        displayedDay = dayKey();
        dailyQuote(displayedDay);
    }
}
refresh();
window.addEventListener("pageshow", refresh);
window.addEventListener("storage", event => {
    if (!event.key || event.key === habitsKey) refresh();
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
setInterval(() => { if (dayKey() !== displayedDay) refresh(); }, 15000);
