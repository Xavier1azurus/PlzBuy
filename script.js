
const feed = document.getElementById("feed");
const toastElement = document.getElementById("toast");

let activeWish = null;
let selectedAmount = 0;
let currentPage = "home";
const savedWishes = new Set();
const followedUsers = new Set();

function showToast(message) {
  toastElement.textContent = message;
  toastElement.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toastElement.classList.remove("show");
  }, 2400);
}

function openModal(id) {
  document.getElementById(id).classList.add("open");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    closeModal(button.dataset.close);
  });
});

document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) {
      backdrop.classList.remove("open");
    }
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    document.querySelectorAll(".modal-backdrop").forEach(modal => {
      modal.classList.remove("open");
    });
    document.getElementById("sidebar").classList.remove("mobile-open");
  }
});

/* CREATE WISH */

function openCreateModal() {
  openModal("create-modal");
}

document.getElementById("create-open").addEventListener("click", openCreateModal);
document.getElementById("top-create").addEventListener("click", openCreateModal);
document.getElementById("mobile-create").addEventListener("click", openCreateModal);

document.getElementById("create-form").addEventListener("submit", event => {
  event.preventDefault();

  const title = document.getElementById("wish-title").value.trim();
  const description = document.getElementById("wish-description").value.trim();
  const price = Number(document.getElementById("wish-price").value);
  const category = document.getElementById("wish-category").value;
  const file = document.getElementById("wish-media-input").files[0];

  if (!title || !description || !Number.isFinite(price) || price <= 0) {
    showToast("Please complete all required fields.");
    return;
  }

  if (file && !file.type.startsWith("image/") && !file.type.startsWith("video/")) {
    showToast("Please choose an image or video.");
    return;
  }

  const card = document.createElement("article");
  card.className = "wish-card";
  card.dataset.id = String(Date.now());
  card.dataset.user = "you";
  card.dataset.category = category.toLowerCase();
  card.dataset.comments = "[]";

  const mediaUrl = file ? URL.createObjectURL(file) : "";

  const media = file
    ? file.type.startsWith("video/")
      ? `<video class="wish-media" src="${mediaUrl}" autoplay muted loop playsinline></video>`
      : `<img class="wish-media" src="${mediaUrl}" alt="Your wish">`
    : `<div class="wish-placeholder"><span>YOUR WISH</span></div>`;

  card.innerHTML = `
    <div class="video-stage">
      ${media}
      <div class="media-shade"></div>
      <div class="video-tag">NEW WISH</div>
      <div class="wish-overlay">
        <div class="creator-line">
          <div class="avatar avatar-blue">Y</div>
          <div>
            <strong>@you</strong>
            <small>${escapeHTML(category)} · just now</small>
          </div>
        </div>
        <h1>${escapeHTML(title)}</h1>
        <p>${escapeHTML(description)}</p>
        <div class="goal-line">
          <strong>$0</strong><span> raised of $${price.toFixed(2)}</span>
          <strong class="goal-percent">0%</strong>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:0%"></div></div>
        <div class="wish-buttons">
          <button class="buy-button">BUY THIS <span>↗</span></button>
          <button class="contribute-button">CONTRIBUTE <span>＋</span></button>
        </div>
      </div>
    </div>
    <div class="action-rail">
      <button class="action-button like-button"><span class="action-icon">♥</span><small>Like</small></button>
      <button class="action-button comment-button"><span class="action-icon">●</span><small>Comment</small></button>
      <button class="action-button save-button"><span class="action-icon">▱</span><small>Save</small></button>
      <button class="action-button share-button"><span class="action-icon">↗</span><small>Share</small></button>
    </div>
  `;

  feed.prepend(card);
  document.getElementById("create-form").reset();
  closeModal("create-modal");
  setPage("home");
  card.scrollIntoView({ behavior: "smooth", block: "start" });
  showToast("Your wish has been posted!");
});

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

/* FEED BUTTONS */

feed.addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;

  const card = button.closest(".wish-card");
  if (!card) return;

  if (button.classList.contains("like-button")) {
    button.classList.toggle("liked");
    showToast(button.classList.contains("liked") ? "Added your like ❤️" : "Like removed");
  }

  if (button.classList.contains("save-button")) {
    const id = card.dataset.id;

    if (savedWishes.has(id)) {
      savedWishes.delete(id);
      button.classList.remove("saved");
      showToast("Removed from saved wishes");
    } else {
      savedWishes.add(id);
      button.classList.add("saved");
      showToast("Wish saved 🔖");
    }

    if (currentPage === "saved" && !savedWishes.has(id)) {
      card.style.display = "none";
    }
  }

  if (button.classList.contains("comment-button")) {
    activeWish = card;
    renderComments(card);
    openModal("comments-modal");
  }

  if (button.classList.contains("share-button")) {
    const shareData = {
      title: "PLZ BUY",
      text: card.querySelector("h1")?.textContent || "Check out this wish!",
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareData.url);
        showToast("Link copied!");
      } else {
        showToast("Sharing isn't available in this browser.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        showToast("Couldn't share right now.");
      }
    }
  }

  if (button.classList.contains("follow-button")) {
    const username = card.dataset.user;

    if (followedUsers.has(username)) {
      followedUsers.delete(username);
      button.textContent = "Follow +";
      button.classList.remove("following");
      showToast("Unfollowed");
    } else {
      followedUsers.add(username);
      button.textContent = "Following ✓";
      button.classList.add("following");
      showToast("Following " + username);
    }
  }

  if (button.classList.contains("buy-button")) {
    showToast("Demo only — real purchases aren't enabled.");
  }

  if (button.classList.contains("contribute-button")) {
    activeWish = card;
    document.getElementById("contribute-title").textContent =
      card.querySelector("h1")?.textContent || "This wish";

    document.getElementById("custom-amount").value = "";
    selectedAmount = 0;

    document.querySelectorAll("[data-amount]").forEach(option => {
      option.classList.remove("selected");
    });

    openModal("contribute-modal");
  }
});

/* CONTRIBUTION DEMO */

document.querySelectorAll("[data-amount]").forEach(button => {
  button.addEventListener("click", () => {
    selectedAmount = Number(button.dataset.amount);
    document.getElementById("custom-amount").value = selectedAmount;

    document.querySelectorAll("[data-amount]").forEach(option => {
      option.classList.toggle("selected", option === button);
    });
  });
});

document.getElementById("custom-amount").addEventListener("input", event => {
  selectedAmount = Number(event.target.value);

  document.querySelectorAll("[data-amount]").forEach(button => {
    button.classList.toggle(
      "selected",
      Number(button.dataset.amount) === selectedAmount
    );
  });
});

document.getElementById("demo-contribute").addEventListener("click", () => {
  const amount = Number(document.getElementById("custom-amount").value);

  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000) {
    showToast("Enter an amount between $1 and $10,000.");
    return;
  }

  closeModal("contribute-modal");
  showToast("Demo contribution selected: $" + amount.toFixed(2) + ". No money was charged.");
});

/* COMMENTS */

function getComments(card) {
  try {
    return JSON.parse(card.dataset.comments || "[]");
  } catch {
    return [];
  }
}

function renderComments(card) {
  const list = document.getElementById("comments-list");
  const comments = getComments(card);

  list.innerHTML = "";

  if (comments.length === 0) {
    list.innerHTML = `<p class="form-hint">No comments yet. Start the conversation!</p>`;
    return;
  }

  comments.forEach(comment => {
    const item = document.createElement("div");
    item.className = "comment";

    const username = document.createElement("strong");
    username.textContent = "@" + comment.user;

    const message = document.createElement("p");
    message.textContent = comment.text;

    item.append(username, message);
    list.appendChild(item);
  });
}

document.getElementById("comment-form").addEventListener("submit", event => {
  event.preventDefault();

  if (!activeWish) return;

  const input = document.getElementById("comment-input");
  const message = input.value.trim();

  if (!message) return;

  const comments = getComments(activeWish);
  comments.push({ user: "you", text: message });
  activeWish.dataset.comments = JSON.stringify(comments);

  input.value = "";
  renderComments(activeWish);
  showToast("Comment added!");
});

/* PAGE NAVIGATION */

function setPage(page) {
  currentPage = page;

  document.querySelectorAll(".wish-card").forEach(card => {
    let visible = true;

    if (page === "saved") {
      visible = savedWishes.has(card.dataset.id);
    }

    if (page === "following") {
      visible = followedUsers.has(card.dataset.user);
    }

    if (page === "profile") {
      visible = card.dataset.user === "you";
    }

    card.style.display = visible ? "" : "none";
  });

  document.querySelectorAll(".nav-item, .mobile-nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  document.getElementById("sidebar").classList.remove("mobile-open");

  const messages = {
    home: "",
    following: "Follow creators to see their wishes here.",
    discover: "Discover is coming soon!",
    saved: "Your saved wishes are shown here.",
    profile: "Your profile is coming soon!"
  };

  if (page !== "home") showToast(messages[page] || "Coming soon!");

  if (page === "home") {
    feed.scrollTo({ top: 0, behavior: "smooth" });
  }
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    setPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-feed]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-feed]").forEach(tab => {
      tab.classList.toggle("selected", tab === button);
    });

    setPage(button.dataset.feed === "following" ? "following" : "home");
  });
});

/* SEARCH */

document.getElementById("search-input").addEventListener("input", event => {
  const query = event.target.value.toLowerCase().trim();

  document.querySelectorAll(".wish-card").forEach(card => {
    const text = (
      card.innerText + " " +
      card.dataset.category + " " +
      card.dataset.user
    ).toLowerCase();

    card.style.display = text.includes(query) ? "" : "none";
  });
});

document.getElementById("mobile-search").addEventListener("click", () => {
  const search = document.getElementById("search-input");
  search.focus();
  showToast("Search is available on larger screens for now.");
});

/* MOBILE MENU */

document.getElementById("mobile-menu").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("mobile-open");
});

/* INITIAL STATE */

setPage("home");
