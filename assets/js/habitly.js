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
function runs(dates) {
    let previous = "";
    let length = 0;
    let best = 0;
    for (const day of [...dates].sort()) {
        const yesterday = daysAgo(1, new Date(day + "T12:00:00"));
        length = previous === yesterday ? length + 1 : 1;
        best = Math.max(best, length);
        previous = day;
    }
    return { best, current: previous >= daysAgo(1) ? length : 0 };
}
function habitCard(habit) {
    const card = element("article", "habit-card", "");
    card.dataset.id = habit.id;
    const top = element("div", "habit-card-top", "");
    const streak = runs(habit.dates).current;
    top.append(element("span", "habit-icon", habit.icon),
        element("span", "streak-badge", "🔥 " + streak + (streak === 1 ? " day" : " days")));
    card.append(top, element("h3", "", habit.name));
    if (habit.description) card.append(element("p", "", habit.description));
    const actions = element("div", "habit-actions", "");
    const done = habit.dates.includes(dayKey());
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
function render(habits) {
    if (byId("today")) byId("today").textContent = new Date().toLocaleDateString("en-IN", {dateStyle: "full"});
    const list = byId("habit-list");
    if (list) {
        list.replaceChildren(...habits.map(habitCard));
        if (!habits.length) list.append(element("p", "", "Add your first habit above to start tracking."));
    }
    if (!byId("done")) return;
    const now = new Date();
    const today = dayKey(now);
    const done = habits.filter(h => h.dates.includes(today)).length;
    byId("done").textContent = done + "/" + habits.length;
    const best = habits.reduce((n, h) => Math.max(n, runs(h.dates).best), 0);
    byId("best").textContent = best + (best === 1 ? " day" : " days");
    // Count eligible habit-days from Monday through today.
    let possible = 0;
    let completed = 0;
    for (let offset = 0; offset <= (now.getDay() + 6) % 7; offset++) {
        const day = daysAgo(offset, now);
        for (const habit of habits) {
            if (day < habit.created) continue;
            possible++;
            if (habit.dates.includes(day)) completed++;
        }
    }
    byId("rate").textContent = (possible ? Math.round(100 * completed / possible) : 0) + "%";
}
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
        id: crypto.randomUUID(), name, icon: "🌱", description: "", created: dayKey(), dates: []
    }), name + " added.")) input.value = "";
    input.focus();
});
byId("habit-list")?.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.closest("article").dataset.id;
    if (button.dataset.action === "delete") {
        if (!confirm("Delete this habit and its completion history?")) return;
        changeHabits(habits => {
            const index = habits.findIndex(h => h.id === id);
            if (index >= 0) habits.splice(index, 1);
        }, "Habit deleted.");
        byId("habit-name").focus();
    } else {
        changeHabits(habits => {
            const habit = habits.find(h => h.id === id);
            if (!habit) return;
            const day = dayKey();
            habit.dates = habit.dates.includes(day) ? habit.dates.filter(d => d !== day) : [...habit.dates, day];
        }, "Daily progress updated.");
        byId("habit-list").querySelector('[data-id="' + CSS.escape(id) + '"] .complete-button')?.focus();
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
