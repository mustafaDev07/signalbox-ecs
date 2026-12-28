// Fills in the page using the same API anyone can call:
// GET /can-i-deploy, GET /freezes and POST /freezes.

const $ = (id) => document.getElementById(id);

const HEADLINES = { CLEAR: "Clear to deploy", STOP: "Stop, don't deploy" };

async function getJson(url, options) {
  const response = await fetch(url, options);
  const body = await response.json();
  if (!response.ok) {
    // FastAPI sends our own errors as text, and validation errors as a list
    const { detail } = body;
    throw new Error(typeof detail === "string" ? detail : detail?.[0]?.msg);
  }
  return body;
}

function showSignal(state, headline, reason) {
  document.body.dataset.signal = state;
  // Only touch the text when it changes, so screen readers don't repeat it
  if ($("headline").textContent !== headline) $("headline").textContent = headline;
  if ($("reason").textContent !== reason) $("reason").textContent = reason;
}

const formatDate = (date) =>
  date.toLocaleString([], {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

function freezeRow(freeze) {
  const start = new Date(freeze.start);
  const end = new Date(freeze.end);
  const now = new Date();
  const status = now < start ? "Upcoming" : now <= end ? "Active" : "Ended";

  const row = document.createElement("li");
  row.className = `freeze ${status.toLowerCase()}`;
  const text = document.createElement("div");
  const title = document.createElement("h3");
  const dates = document.createElement("p");
  const tag = document.createElement("span");
  // textContent, never innerHTML: the reason is typed in by people
  title.textContent = freeze.reason;
  dates.textContent = `${formatDate(start)} to ${formatDate(end)}`;
  tag.className = "tag";
  tag.textContent = status;
  text.append(title, dates);
  row.append(text, tag);
  return row;
}

async function refresh() {
  try {
    const [answer, freezes] = await Promise.all([
      getJson("/can-i-deploy"),
      getJson("/freezes"),
    ]);
    showSignal(answer.allowed ? "clear" : "stop", HEADLINES[answer.signal], answer.reason);
    document.querySelectorAll("#rules .freeze").forEach((row) => row.remove());
    freezes.sort((a, b) => new Date(a.start) - new Date(b.start));
    $("rules").append(...freezes.map(freezeRow));
    $("empty").hidden = freezes.length > 0;
  } catch {
    // If we can't ask, never leave an old "clear" on screen
    showSignal("unknown", "No answer", "Can't reach Signalbox. Hold your deploy until it's back.");
  }
}

// datetime-local inputs want "2026-12-28T17:30" in the visitor's own time
function toInputValue(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function resetForm() {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  $("freeze-reason").value = "";
  $("freeze-start").value = toInputValue(now);
  $("freeze-end").value = toInputValue(tomorrow);
}

$("freeze-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.target.querySelector("button");
  const message = $("form-message");
  const start = new Date($("freeze-start").value);
  const end = new Date($("freeze-end").value);

  if (end <= start) {
    message.textContent = "The end must be after the start.";
    return;
  }

  button.disabled = true;
  message.textContent = "";
  try {
    await getJson("/freezes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        start: start.toISOString(),
        end: end.toISOString(),
        reason: $("freeze-reason").value.trim(),
      }),
    });
    resetForm();
    message.textContent = "Freeze added.";
    await refresh();
  } catch (error) {
    message.textContent = `Couldn't add the freeze: ${error.message || "please try again"}.`;
  } finally {
    button.disabled = false;
  }
});

function tick() {
  $("clock").textContent = `${new Date().toISOString().slice(11, 16)} UTC`;
}

$("zone").textContent = ` (${Intl.DateTimeFormat().resolvedOptions().timeZone})`;
resetForm();
tick();
refresh();
setInterval(tick, 1000);
setInterval(refresh, 30000);
