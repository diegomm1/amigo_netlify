const $ = (s) => document.querySelector(s);
const people = $("#people");
let credentials = [];

function addPerson(focus) {
  const row = document.createElement("div");
  row.className = "row";
  const input = document.createElement("input");
  input.maxLength = 50;
  input.autocomplete = "off";
  row.append(input);
  if (people.children.length) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "secondary";
    remove.textContent = "✕";
    remove.setAttribute("aria-label", "Quitar participante");
    remove.onclick = () => { row.remove(); renumber(); };
    row.append(remove);
  }
  people.append(row);
  renumber();
  if (focus) input.focus();
}

function renumber() {
  people.querySelectorAll("input").forEach((input, i) => {
    input.placeholder = i ? `Nombre del participante ${i + 1}` : "Pablo";
    input.setAttribute("aria-label", `Participante ${i + 1}`);
  });
}

async function post(url, data, headers = {}) {
  let res, out;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(data) });
    out = await res.json();
  } catch {
    throw new Error(res?.status === 429 ? "Demasiados intentos. Espera un minuto." : "No se ha podido conectar. Inténtalo de nuevo.");
  }
  if (!res.ok) throw new Error(res.status === 429 ? "Demasiados intentos. Espera un minuto." : out.error);
  return out;
}

function onSubmit(form, action) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.submitter ?? form.querySelector("button:not([type=button])");
    const error = form.querySelector(".error");
    if (button.disabled) return;
    button.disabled = true;
    error.textContent = "";
    try { await action(); } catch (e) { error.textContent = e.message; }
    button.disabled = false;
  });
}

function show(id) {
  document.querySelectorAll("section").forEach((s) => (s.hidden = s.id !== id));
  document.querySelectorAll("nav a").forEach((a) => a.toggleAttribute("aria-current", a.hash === `#${id}`));
  window.scrollTo(0, 0);
}

function route() {
  if (!credentials.length) show(location.hash === "#ver" ? "ver" : "organizar");
}

onSubmit($("#draw-form"), async () => {
  const participants = [...people.querySelectorAll("input")].map((i) => i.value.normalize("NFKC").trim().replace(/\s+/g, " "));
  if (participants.length < 2) throw new Error("Necesitas al menos dos participantes.");
  if (participants.some((n) => !n)) throw new Error("Rellena o quita los campos vacíos.");
  if (new Set(participants.map((n) => n.toLocaleLowerCase("es"))).size < participants.length) throw new Error("Hay nombres repetidos.");
  const secret = $("#secret").value.trim();
  if (!secret) throw new Error("Escribe la clave de organizador.");
  const out = await post("/api/create-draw", { participants, requestId: crypto.randomUUID() }, { "x-admin-secret": encodeURIComponent(secret) });
  credentials = out.credentials;
  $("#secret").value = "";
  $("#rows").replaceChildren(...credentials.map(({ name, password }) => {
    const tr = document.createElement("tr");
    for (const text of [name, password]) tr.insertCell().textContent = text;
    return tr;
  }));
  show("credenciales");
});

const asText = () => credentials.map((c) => `${c.name}: ${c.password}`).join("\n") + "\n";

$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(asText());
    $("#status").textContent = "Contraseñas copiadas.";
  } catch {
    $("#status").textContent = "No se han podido copiar. Usa la descarga.";
  }
};

$("#download").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([asText()], { type: "text/plain;charset=utf-8" }));
  link.download = "contraseñas-amigo-invisible.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

$("#done").onclick = () => {
  if ($("#done").dataset.sure) return location.replace("/");
  $("#done").dataset.sure = "1";
  $("#done").textContent = "Pulsa otra vez para salir";
};

onSubmit($("#reveal-form"), async () => {
  const out = await post("/api/reveal", { name: $("#name").value, password: $("#password").value });
  $("#friend").textContent = out.assignment;
  $("#reveal-form").reset();
  $("#reveal-form").hidden = true;
  $("#result").hidden = false;
});

function resetReveal() {
  $("#friend").textContent = "";
  $("#result").hidden = true;
  $("#reveal-form").hidden = false;
}
$("#change").onclick = resetReveal;
$("#add").onclick = () => addPerson(true);
window.addEventListener("hashchange", () => { resetReveal(); route(); });
window.addEventListener("beforeunload", (e) => { if (credentials.length && !$("#done").dataset.sure) e.preventDefault(); });
addPerson();
route();
