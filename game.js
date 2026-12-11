(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const GRID_SIZE = 7;
  const HUB = { row: 3, col: 3 };
  const key = (row, col) => `${row},${col}`;

  const tools = [
    { type: "path", title: "Step-free path", description: "Connect homes and places", glyph: "↔", cost: 1, shortcut: "1" },
    { type: "quiet", title: "Quiet nook", description: "Calm space to join in", glyph: "☾", cost: 2, shortcut: "2" },
    { type: "garden", title: "Community garden", description: "Grow and share together", glyph: "✿", cost: 2, shortcut: "3" },
    { type: "maker", title: "Makerspace", description: "Make room for ideas", glyph: "⚙", cost: 2, shortcut: "4" },
    { type: "play", title: "Play park", description: "Games with an open spot", glyph: "✦", cost: 2, shortcut: "5" }
  ];

  const rounds = [
    {
      id: "asha", name: "Asha", avatar: "A", tagline: "New to the block", home: { row: 2, col: 0 }, space: "quiet",
      need: "Asha is new here and would like a gentle way to get to know everyone. Let's make a calm place to join at her own pace.",
      choices: [
        { text: "Ask Asha what would help her feel comfortable joining in.", points: 3, feedback: "You listened before making a plan. Asking what someone wants helps your invitation fit them." },
        { text: "Invite Asha to choose an activity for the quiet nook.", points: 2, feedback: "You made room for Asha's ideas and gave her a real part in shaping the space." },
        { text: "Leave a clear spot open and let Asha know she can join any time.", points: 1, feedback: "An open invitation helps. Pairing it with a check-in can make sure Asha feels noticed, too." }
      ],
      welcome: "You asked Asha what felt comfortable and made a calm place she could help shape."
    },
    {
      id: "noah", name: "Noah", avatar: "N", tagline: "A keen gardener", home: { row: 0, col: 4 }, space: "garden",
      need: "Noah uses a wheelchair and loves plants. A step-free route and a chance to shape the garden together make it easier for him to take part.",
      choices: [
        { text: "Ask Noah which route and garden setup work best for him.", points: 3, feedback: "You asked Noah rather than guessing. The map's paths are step-free, and his input guides the shared space." },
        { text: "Invite Noah to plan a garden bed with the neighbors.", points: 2, feedback: "You welcomed Noah as a co-designer, not just a guest. Shared decisions help everyone contribute." },
        { text: "Make a step-free route and tell Noah the garden is ready for him.", points: 1, feedback: "You noticed an access barrier and acted on it. Checking what Noah prefers would make the welcome even more personal." }
      ],
      welcome: "You connected Noah's home to a step-free garden and made sure his ideas could shape it."
    },
    {
      id: "mina", name: "Mina", avatar: "M", tagline: "Full of good ideas", home: { row: 6, col: 2 }, space: "maker",
      need: "Mina was skipped when teams were being picked. A makerspace can help everyone see what she brings, but she should get to choose how to join.",
      choices: [
        { text: "Speak up: 'Let's ask Mina what she'd like to make with us.'", points: 3, feedback: "You noticed someone being left out and backed up a fair invitation. Speaking up can shift the whole group's habits." },
        { text: "Ask Mina to share an idea, then help the group build on it.", points: 2, feedback: "You gave Mina's contribution space and invited cooperation instead of deciding for her." },
        { text: "Tell the group there is room for one more person on the team.", points: 1, feedback: "You opened a spot. Naming Mina and asking what she wants would make the invitation clearer." }
      ],
      welcome: "You made space for Mina's voice and helped the group see teamwork as better with her in it."
    },
    {
      id: "zuri", name: "Zuri", avatar: "Z", tagline: "Ready for a game", home: { row: 4, col: 6 }, space: "play",
      need: "Zuri is watching other kids play and isn't sure how to join. A friendly, specific invitation can turn 'maybe' into a real place in the game.",
      choices: [
        { text: "Invite Zuri to play with you and ask which game sounds fun.", points: 3, feedback: "You made the invitation direct and gave Zuri a choice. Small, specific welcomes are easier to accept." },
        { text: "Ask the group to make room and let Zuri pick a role.", points: 2, feedback: "You helped the group cooperate and made space for Zuri's preferences." },
        { text: "Tell Zuri there's a spot in the park whenever she's ready.", points: 1, feedback: "You made the possibility clear. Going over together or asking what she'd like can make joining feel less uncertain." }
      ],
      welcome: "You gave Zuri a clear invitation and a chance to shape the play."
    }
  ];

  const spaceNames = Object.fromEntries(tools.map((tool) => [tool.type, tool.title]));
  const state = {
    started: false,
    roundIndex: 0,
    score: 0,
    materials: 22,
    selectedTool: "path",
    selectedChoice: -1,
    completed: new Set(),
    roundDone: false,
    tiles: new Map([[key(HUB.row, HUB.col), { type: "hub", title: "Welcome Hub" }]]),
    history: []
  };

  const homeAt = new Map(rounds.map((round) => [key(round.home.row, round.home.col), round]));
  const currentRound = () => rounds[state.roundIndex];
  const toolByType = (type) => tools.find((tool) => tool.type === type);
  const adjacentKeys = (row, col) => [key(row - 1, col), key(row + 1, col), key(row, col - 1), key(row, col + 1)];

  function connectedTileKeys() {
    const start = key(HUB.row, HUB.col);
    const seen = new Set([start]);
    const queue = [start];
    while (queue.length) {
      const current = queue.shift();
      const [row, col] = current.split(",").map(Number);
      for (const next of adjacentKeys(row, col)) {
        if (!seen.has(next) && state.tiles.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return seen;
  }

  function homesWithAConnectedRoute(connected) {
    return rounds.filter((round) => adjacentKeys(round.home.row, round.home.col).some((homeNeighbor) => connected.has(homeNeighbor)));
  }

  function announce(text) {
    $("gameMessage").textContent = text;
  }

  function messageMission(text, kind = "") {
    const box = $("missionMessage");
    box.textContent = text;
    box.className = `mission-message${kind ? ` is-${kind}` : ""}`;
  }

  function renderTools() {
    const list = $("toolList");
    list.replaceChildren();
    for (const tool of tools) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tool-card";
      button.dataset.tool = tool.type;
      button.setAttribute("aria-pressed", String(state.selectedTool === tool.type));
      button.setAttribute("aria-label", `${tool.title}, costs ${tool.cost} build ${tool.cost === 1 ? "tile" : "tiles"}, keyboard shortcut ${tool.shortcut}`);
      button.innerHTML = `<span class="tool-glyph" aria-hidden="true">${tool.glyph}</span><span class="tool-copy"><strong>${tool.title}</strong><span>${tool.description}</span></span><span class="tool-cost">${tool.cost} tile <kbd class="tool-shortcut">${tool.shortcut}</kbd></span>`;
      button.addEventListener("click", () => selectTool(tool.type));
      list.append(button);
    }
  }

  function selectTool(type) {
    if (state.roundDone || !toolByType(type)) return;
    state.selectedTool = type;
    renderTools();
    updateMapInstructions();
    announce(`${toolByType(type).title} selected. Now choose an empty tile on the map.`);
  }

  function updateMapInstructions() {
    const tool = toolByType(state.selectedTool);
    const round = currentRound();
    $("mapInstructions").textContent = `${tool.title} selected. Place ${spaceNames[round.space]} beside ${round.name}'s home, then connect it to the Welcome Hub with step-free paths.`;
  }

  function renderBoard() {
    const board = $("gameBoard");
    const connected = connectedTileKeys();
    board.replaceChildren();
    for (let row = 0; row < GRID_SIZE; row += 1) {
      for (let col = 0; col < GRID_SIZE; col += 1) {
        const cellKey = key(row, col);
        const tile = state.tiles.get(cellKey);
        const resident = homeAt.get(cellKey);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "board-cell";
        button.dataset.cell = cellKey;
        button.disabled = Boolean(resident || tile?.type === "hub" || state.roundDone);

        if (resident) {
          const welcomed = state.completed.has(resident.id);
          button.classList.add("tile-home");
          if (welcomed) button.classList.add("home-welcomed");
          button.setAttribute("aria-label", `${resident.name}'s home${welcomed ? "; feels included" : "; resident would like a welcome"}`);
          button.innerHTML = `<span class="home-avatar" aria-hidden="true">${resident.avatar}</span><span class="cell-label">${resident.name}</span>`;
        } else if (tile) {
          button.classList.add(`tile-${tile.type}`);
          if (connected.has(cellKey)) button.classList.add("is-connected");
          button.setAttribute("aria-label", `${tile.title}${connected.has(cellKey) ? ", connected to the Welcome Hub" : ", not yet connected to the Welcome Hub"}`);
          button.innerHTML = `<span class="cell-glyph" aria-hidden="true">${tile.type === "hub" ? "✦" : toolByType(tile.type).glyph}</span><span class="cell-label">${tile.type === "hub" ? "Welcome Hub" : tile.title}</span>`;
        } else {
          button.setAttribute("aria-label", `Empty tile, row ${row + 1}, column ${col + 1}. Place ${toolByType(state.selectedTool).title}.`);
          button.innerHTML = `<span class="cell-glyph empty-glyph" aria-hidden="true">+</span><span class="cell-label">open</span>`;
        }
        if (!tile && !resident) {
          const round = currentRound();
          const nearHome = adjacentKeys(round.home.row, round.home.col).includes(cellKey);
          if (nearHome) button.classList.add("is-target");
        }
        board.append(button);
      }
    }
    const connectedHomes = homesWithAConnectedRoute(connected).length;
    $("connectedCount").textContent = `${connectedHomes} connected`;
    $("tileCount").textContent = String(state.tiles.size - 1);
    $("undoMove").disabled = state.history.length === 0 || state.roundDone;
  }

  function renderChoices() {
    const round = currentRound();
    const list = $("choiceList");
    list.replaceChildren();
    round.choices.forEach((choice, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice-button";
      button.dataset.choice = String(index);
      button.disabled = state.roundDone;
      button.setAttribute("aria-pressed", String(state.selectedChoice === index));
      button.innerHTML = `<span class="choice-radio" aria-hidden="true">✓</span><span class="choice-copy"></span>`;
      button.querySelector(".choice-copy").textContent = choice.text;
      button.addEventListener("click", () => chooseAction(index));
      list.append(button);
    });
    const feedback = $("choiceFeedback");
    if (state.selectedChoice >= 0) {
      feedback.hidden = false;
      feedback.textContent = round.choices[state.selectedChoice].feedback;
    } else {
      feedback.hidden = true;
      feedback.textContent = "";
    }
  }

  function chooseAction(index) {
    if (state.roundDone) return;
    state.selectedChoice = index;
    renderChoices();
    const choice = currentRound().choices[index];
    messageMission(choice.feedback);
  }

  function renderResidents() {
    const list = $("residentList");
    list.replaceChildren();
    for (const [index, round] of rounds.entries()) {
      const done = state.completed.has(round.id);
      const current = index === state.roundIndex && !state.roundDone;
      const row = document.createElement("div");
      row.className = `resident-row${done ? " is-done" : ""}${current ? " is-current" : ""}`;
      row.innerHTML = `<span class="resident-mini" aria-hidden="true">${round.avatar}</span><span class="resident-info"><strong></strong><span></span></span><span class="resident-status">${done ? "Included ✓" : current ? "Your focus" : "To meet"}</span>`;
      row.querySelector(".resident-info strong").textContent = round.name;
      row.querySelector(".resident-info span").textContent = done ? "Has a place in the community" : round.tagline;
      list.append(row);
    }
    $("neighborsCount").textContent = `${state.completed.size} / ${rounds.length} included`;
  }

  function renderMission() {
    const round = currentRound();
    $("roundPill").textContent = `NEIGHBOR ${state.roundIndex + 1}`;
    $("roundValue").textContent = `${state.roundIndex + 1} / ${rounds.length}`;
    $("residentName").textContent = round.name;
    $("residentTagline").textContent = round.tagline;
    $("residentNeed").textContent = round.need;
    $("residentAvatar").textContent = round.avatar;
    $("progressBar").style.width = `${(state.completed.size / rounds.length) * 100}%`;
    $("scoreValue").textContent = String(state.score);
    $("materialsValue").textContent = String(state.materials);
    $("checkInclusion").hidden = state.roundDone;
    $("roundSuccess").hidden = !state.roundDone;
    $("choiceList").setAttribute("aria-label", `Choose a welcoming action for ${round.name}`);
    updateMapInstructions();
    renderChoices();
    renderResidents();
    renderBoard();
  }

  function placeTile(cellKey) {
    if (!state.started || state.roundDone) return;
    const [row, col] = cellKey.split(",").map(Number);
    if (homeAt.has(cellKey) || state.tiles.has(cellKey)) return;
    const tool = toolByType(state.selectedTool);
    if (state.materials < tool.cost) {
      announce(`You need ${tool.cost} build ${tool.cost === 1 ? "tile" : "tiles"} for a ${tool.title}. Undo a tile if you want to free some.`);
      return;
    }
    state.materials -= tool.cost;
    state.tiles.set(cellKey, { type: tool.type, title: tool.title });
    state.history.push({ cellKey, cost: tool.cost, title: tool.title });
    renderBoard();
    $("materialsValue").textContent = String(state.materials);
    const round = currentRound();
    const isNearCurrentHome = adjacentKeys(round.home.row, round.home.col).includes(cellKey);
    const connected = connectedTileKeys().has(cellKey);
    if (tool.type === round.space && isNearCurrentHome && connected) {
      announce(`${tool.title} is beside ${round.name}'s home and connected to the Welcome Hub. You're ready to check the welcome.`);
      messageMission(`Great placement: the ${tool.title.toLowerCase()} is beside ${round.name}'s home and on a connected route. Choose a kind response, then check the welcome.`, "success");
    } else if (tool.type === round.space && isNearCurrentHome) {
      announce(`${tool.title} is beside ${round.name}'s home. Add step-free paths to connect it to the Welcome Hub.`);
      messageMission(`${tool.title} is in the right spot. Connect it to the Welcome Hub with step-free paths.`, "warning");
    } else if (tool.type === round.space) {
      announce(`${tool.title} placed. To help ${round.name} this round, put another ${spaceNames[round.space].toLowerCase()} beside their home.`);
      messageMission(`Place ${spaceNames[round.space].toLowerCase()} next to ${round.name}'s home. You can undo this tile if you want to move it.`, "warning");
    } else if (connected) {
      announce(`${tool.title} connected to the Welcome Hub at row ${row + 1}, column ${col + 1}.`);
      messageMission(`${tool.title} is connected to the Welcome Hub. Keep building a route toward ${round.name}'s home.`, "success");
    } else {
      announce(`${tool.title} placed at row ${row + 1}, column ${col + 1}. Connect it to a path that reaches the Welcome Hub.`);
      messageMission(`${tool.title} is down. A connected path needs to touch the Welcome Hub, so extend from an existing path or shared place.`, "warning");
    }
  }

  function undoTile() {
    if (state.roundDone || !state.history.length) return;
    const last = state.history.pop();
    state.tiles.delete(last.cellKey);
    state.materials += last.cost;
    renderBoard();
    $("materialsValue").textContent = String(state.materials);
    announce(`${last.title} removed and ${last.cost} build ${last.cost === 1 ? "tile" : "tiles"} returned. You can choose a different map tile.`);
    messageMission("Last build undone. Your materials are back; choose a different empty tile.");
  }

  function checkWelcome() {
    if (state.selectedChoice < 0) {
      messageMission(`Choose how to welcome ${currentRound().name} first. There is no timer.`, "warning");
      $("choiceList").querySelector("button")?.focus();
      return;
    }
    const round = currentRound();
    const connected = connectedTileKeys();
    const homeNeighbors = adjacentKeys(round.home.row, round.home.col);
    const adjacentSpace = [...state.tiles.entries()].find(([cellKey, tile]) => tile.type === round.space && homeNeighbors.includes(cellKey));

    if (!adjacentSpace) {
      const wrongSpace = [...state.tiles.entries()].some(([cellKey, tile]) => tile.type !== "path" && tile.type !== "hub" && homeNeighbors.includes(cellKey));
      messageMission(wrongSpace ? `A shared place is near ${round.name}'s home. Add the ${spaceNames[round.space].toLowerCase()} beside their home for this round.` : `Place the ${spaceNames[round.space].toLowerCase()} on a tile right beside ${round.name}'s home.`, "warning");
      return;
    }
    if (!connected.has(adjacentSpace[0])) {
      messageMission(`The ${spaceNames[round.space].toLowerCase()} is beside ${round.name}'s home. Add step-free paths until it connects to the Welcome Hub.`, "warning");
      return;
    }

    const choice = round.choices[state.selectedChoice];
    const points = 4 + choice.points;
    state.score += points;
    state.completed.add(round.id);
    state.roundDone = true;
    state.history = [];
    state.materials = Math.min(30, state.materials + 2);
    $("successTitle").textContent = `${round.name} has a place here!`;
    $("successText").textContent = `${round.welcome} ${choice.feedback}`;
    $("checkInclusion").hidden = true;
    $("roundSuccess").hidden = false;
    $("materialsValue").textContent = String(state.materials);
    $("scoreValue").textContent = String(state.score);
    $("progressBar").style.width = `${(state.completed.size / rounds.length) * 100}%`;
    $("choiceList").querySelectorAll("button").forEach((button) => { button.disabled = true; });
    $("undoMove").disabled = true;
    $("continueRound").focus();
    renderResidents();
    renderBoard();
    messageMission(`Welcome made! ${round.name}'s space is on an accessible route to the Welcome Hub.`, "success");
    announce(`${round.name} feels included. You earned ${points} belonging points, and the block gained 2 build tiles.`);
  }

  function showFinal() {
    $("gameScreen").hidden = true;
    $("finalScreen").hidden = false;
    $("finalScore").textContent = String(state.score);
    const high = state.score >= 24;
    $("finalMessage").textContent = high
      ? "You listened, invited, made access part of the plan, and spoke up when someone was left out. Your neighbors helped shape a block where everyone can join in."
      : "You made room for four neighbors and connected them to a shared community. Every thoughtful invitation is a beginning—and you can keep practicing how to make the welcome clearer.";
    const chips = $("finalNeighbors");
    chips.replaceChildren();
    for (const round of rounds) {
      const chip = document.createElement("span");
      chip.className = "final-neighbor";
      chip.textContent = `${round.avatar} ${round.name} · included`;
      chips.append(chip);
    }
    $("playAgain").focus();
  }

  function continueRound() {
    if (!state.roundDone) return;
    if (state.roundIndex >= rounds.length - 1) {
      showFinal();
      return;
    }
    state.roundIndex += 1;
    state.selectedChoice = -1;
    state.roundDone = false;
    state.selectedTool = "path";
    renderMission();
    renderTools();
    const round = currentRound();
    messageMission(`Now meet ${round.name}. Choose a response, build their shared place beside their home, and connect it to the hub.`);
    announce(`Round ${state.roundIndex + 1}: meet ${round.name}.`);
    $("missionHeading").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function resetState() {
    state.started = false;
    state.roundIndex = 0;
    state.score = 0;
    state.materials = 22;
    state.selectedTool = "path";
    state.selectedChoice = -1;
    state.completed = new Set();
    state.roundDone = false;
    state.tiles = new Map([[key(HUB.row, HUB.col), { type: "hub", title: "Welcome Hub" }]]);
    state.history = [];
  }

  function startGame() {
    resetState();
    state.started = true;
    $("startScreen").hidden = true;
    $("finalScreen").hidden = true;
    $("gameScreen").hidden = false;
    renderTools();
    renderMission();
    messageMission("Choose a welcoming action, build the right shared place by their home, and connect it to the hub.");
    announce("Welcome Block started. The Welcome Hub is ready. Meet Asha first.");
    $("missionHeading").focus?.();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  $("startGame").addEventListener("click", startGame);
  $("playAgain").addEventListener("click", startGame);
  $("restartGame").addEventListener("click", () => {
    resetState();
    $("gameScreen").hidden = true;
    $("finalScreen").hidden = true;
    $("startScreen").hidden = false;
    $("startGame").focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  $("checkInclusion").addEventListener("click", checkWelcome);
  $("continueRound").addEventListener("click", continueRound);
  $("undoMove").addEventListener("click", undoTile);
  $("gameBoard").addEventListener("click", (event) => {
    const cell = event.target.closest("[data-cell]");
    if (cell && !cell.disabled) placeTile(cell.dataset.cell);
  });
  $("choiceList").addEventListener("click", (event) => {
    const choice = event.target.closest("[data-choice]");
    if (choice) chooseAction(Number(choice.dataset.choice));
  });
  document.addEventListener("keydown", (event) => {
    if (!state.started || state.roundDone || event.altKey || event.ctrlKey || event.metaKey) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    const tool = tools.find((item) => item.shortcut === event.key);
    if (tool) {
      event.preventDefault();
      selectTool(tool.type);
    }
  });
})();
