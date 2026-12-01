
const feed = document.getElementById("feed");
const toast = document.getElementById("toast");

let activeCard = null;
let savedWishes = new Set();
let currentPage = "home";
let toastTimeout;

// Notifications
function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}

// Modal controls
function openModal(id) {
  document.getElementById(id).classList.add("show");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("show");
}

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    closeModal(button.dataset.close);
  });
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.remove("show");
    }
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    document.querySelectorAll(".modal.show").forEach(modal => {
      modal.classList.remove("show");
    });
  }
});

// Create buttons
document.getElementById("createButton").addEventListener("click", () => {
  openModal("createModal");
});

document.getElementById("mobileCreate").addEventListener("click", () => {
  openModal("createModal");
});

// Search placeholder
document.getElementById("mobileSearch").addEventListener("click", () => {
  notify("Search is coming soon!");
});

// Safe text helper
function makeElement(tag, className, content) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;

  return element;
}

// Likes, saves, comments and sharing
function setupCard(card) {
  if (card.dataset.initialized === "true") return;
  card.dataset.initialized = "true";

  const like = card.querySelector(".like-button");
  const save = card.querySelector(".save-button");
  const comment = card.querySelector(".comment-button");
  const share = card.querySelector(".share-button");
  const buy = card.querySelector(".buy-button");
  const contribute = card.querySelector(".contribute-button");

  like.addEventListener("click", () => {
    const liked = like.classList.toggle("liked");
    const icon = like.querySelector(".action-icon");

    icon.textContent = liked ? "♥" : "♡";

    if (!like.dataset.baseCount) {
      like.dataset.baseCount = like.querySelector("small").textContent;
    }

    const base = Number(like.dataset.baseCount.replace(/[^0-9]/g, "")) || 0;
    const updated = liked ? base + 1 : base;

    like.querySelector("small").textContent =
      updated >= 1000
        ? (updated / 1000).toFixed(1) + "k"
        : updated.toString();

    notify(liked ? "Added to your likes ❤️" : "Like removed");
  });

  save.addEventListener("click", () => {
    const isSaved = save.classList.toggle("saved");
    const icon = save.querySelector(".action-icon");

    icon.textContent = isSaved ? "▣" : "▱";

    if (isSaved) {
      savedWishes.add(card);
    } else {
      savedWishes.delete(card);
    }

    notify(isSaved ? "Wish saved 🔖" : "Removed from saved");
    
    if (currentPage === "saved" && !isSaved) {
      card.style.display = "none";
    }
  });

  comment.addEventListener("click", () => {
    activeCard = card;
    renderComments();
    openModal("commentsModal");
  });

  share.addEventListener("click", async () => {
    const title = card.querySelector("h2").textContent;
    const shareText = `${title} — PLZ BUY`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "PLZ BUY",
          text: shareText
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          notify("Sharing wasn't available.");
        }
      }
    } else if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareText);
        notify("Copied! Send it to a friend.");
      } catch {
        notify("Sharing isn't available in this browser.");
      }
    } else {
      notify("Sharing isn't available in this browser.");
    }
  });

  buy.addEventListener("click", () => {
    notify("Purchase checkout is coming soon!");
  });

  contribute.addEventListener("click", () => {
    activeCard = card;
    document.getElementById("contributionAmount").value = "";
    document.querySelectorAll("[data-amount]").forEach(button => {
      button.classList.remove("selected");
    });
    openModal("contributeModal");
  });
}

// Set up starter posts
document.querySelectorAll(".wish-card").forEach(setupCard);

// Comments
function renderComments() {
  const list = document.getElementById("commentsList");
  list.replaceChildren();

  if (!activeCard) return;

  const comments = JSON.parse(activeCard.dataset.comments || "[]");

  if (comments.length === 0) {
    list.appendChild(
      makeElement("p", "form-note", "No comments yet. Be the first!")
    );
  }

  comments.forEach(message => {
    list.appendChild(makeElement("div", "comment-item", message));
  });
}

document.getElementById("commentForm").addEventListener("submit", event => {
  event.preventDefault();

  const input = document.getElementById("commentInput");
  const message = input.value.trim();

  if (!message || !activeCard) return;

  const comments = JSON.parse(activeCard.dataset.comments || "[]");
  comments.push(message);

  activeCard.dataset.comments = JSON.stringify(comments);

  input.value = "";
  renderComments();
  notify("Comment added!");
});

// Contribution demo
document.querySelectorAll("[data-amount]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-amount]").forEach(item => {
      item.classList.remove("selected");
    });

    button.classList.add("selected");

    document.getElementById("contributionAmount").value =
      button.dataset.amount;
  });
});

document.getElementById("confirmContribution").addEventListener("click", () => {
  const amount = Number(
    document.getElementById("contributionAmount").value
  );

  if (!Number.isFinite(amount) || amount <= 0) {
    notify("Please enter a valid amount.");
    return;
  }

  notify(`$${amount.toFixed(2)} selected — demo only!`);
  closeModal("contributeModal");
});

// Funding display
function updateFunding(card, raised, goal) {
  const percentage = Math.min(100, (raised / goal) * 100);

  card.querySelector(".raised-text").textContent =
    "$" + raised.toFixed(2);

  card.querySelector(".goal-text").textContent =
    "$" + goal.toFixed(2) + " goal";

  card.querySelector(".funding-fill").style.width =
    percentage + "%";

  card.querySelector(".funding-percent").textContent =
    percentage.toFixed(0) + "% funded";
}

// Create wish
document.getElementById("wishForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = document.getElementById("wishTitle").value.trim();
  const goal = Number(document.getElementById("wishPrice").value);
  const description =
    document.getElementById("wishDescription").value.trim();

  const file = document.getElementById("wishMedia").files[0];

  if (!title || !Number.isFinite(goal) || goal <= 0 || goal > 100000) {
    notify("Please enter a valid wish and price.");
    return;
  }

  if (file && !file.type.startsWith("image/") &&
      !file.type.startsWith("video/")) {
    notify("Please select a photo or video.");
    return;
  }

  const card = document.createElement("article");
  card.className = "wish-card";
  card.dataset.user = "newuser";
  card.dataset.raised = "0";
  card.dataset.goal = String(goal);
  card.dataset.comments = "[]";

  const stage = makeElement("div", "video-stage");

  if (file) {
    const url = URL.createObjectURL(file);

    const media = document.createElement(
      file.type.startsWith("video/") ? "video" : "img"
    );

    media.className = "wish-media";
    media.src = url;

    if (media.tagName === "VIDEO") {
      media.autoplay = true;
      media.muted = true;
      media.loop = true;
      media.playsInline = true;
    } else {
      media.alt = title;
    }

    stage.appendChild(media);
  } else {
    const media = makeElement("div", "wish-media");
    media.style.background =
      "linear-gradient(145deg, #30234a, #13121b)";
    stage.appendChild(media);
  }

  stage.appendChild(makeElement("div", "media-shade"));

  const content = makeElement("div", "wish-content");

  content.appendChild(
    makeElement("span", "wish-label", "✦ SOMEONE'S WISH")
  );

  const creator = makeElement("div", "creator");
  const avatar = makeElement("div", "creator-avatar", "N");
  const creatorInfo = document.createElement("div");

  creatorInfo.append(
    makeElement("strong", "", "@newuser"),
    makeElement("small", "", "Wishing for something special")
  );

  creator.append(avatar, creatorInfo);

  content.appendChild(creator);
  content.appendChild(makeElement("h2", "", title));
  content.appendChild(makeElement("p", "wish-caption", description));

  const product = makeElement("div", "product-line");
  product.append(
    makeElement("span", "", "⌁"),
    makeElement("span", "", title),
    makeElement("span", "product-price", "$" + goal.toFixed(2))
  );

  content.appendChild(product);

  const funding = makeElement("div", "funding-row");
  const raisedBox = document.createElement("div");

  raisedBox.append(
    makeElement("strong", "raised-text", "$0.00"),
    makeElement("span", "", " raised")
  );

  funding.append(
    raisedBox,
    makeElement("span", "goal-text", "$" + goal.toFixed(2) + " goal")
  );

  content.appendChild(funding);

  const track = makeElement("div", "funding-track");
  track.appendChild(makeElement("div", "funding-fill"));
  content.appendChild(track);

  content.appendChild(makeElement("div", "funding-percent", "0% funded"));

  const purchase = makeElement("div", "purchase-actions");
  purchase.append(
    makeElement("button", "buy-button", "Buy this ↗"),
    makeElement("button", "contribute-button", "Contribute")
  );

  content.appendChild(purchase);
  stage.appendChild(content);

  const rail = makeElement("div", "action-rail");

  const actions = [
    ["like-button", "♡", "0"],
    ["comment-button", "●", "Comments"],
    ["save-button", "▱", "Save"],
    ["share-button", "↗", "Share"]
  ];

  actions.forEach(([className, symbol, label]) => {
    const button = makeElement("button", `action-button ${className}`);
    button.setAttribute("aria-label", label);

    button.append(
      makeElement("span", "action-icon", symbol),
      makeElement("small", "", label)
    );

    rail.appendChild(button);
  });

  rail.appendChild(makeElement("div", "rail-avatar", "N"));

  card.append(stage, rail);

  feed.prepend(card);
  setupCard(card);

  document.getElementById("wishForm").reset();
  closeModal("createModal");

  currentPage = "home";
  setPage("home");

  notify("Your wish has been added to this demo!");
  card.scrollIntoView({ behavior: "smooth" });
});

// Navigation
function setPage(page) {
  currentPage = page;

  document.querySelectorAll(".nav-link, .mobile-nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  document.querySelectorAll(".wish-card").forEach(card => {
    let show = true;

    if (page === "saved") {
      show = savedWishes.has(card);
    }

    if (page === "following") {
      show = false;
    }

    card.style.display = show ? "" : "none";
  });

  if (page === "saved" && savedWishes.size === 0) {
    notify("You haven't saved any wishes yet.");
  }

  if (page === "following") {
    notify("Following feed is coming soon!");
  }

  if (page === "profile") {
    notify("Your profile is coming soon!");
  }

  if (page === "discover") {
    notify("Discover is coming soon!");
  }

  feed.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    setPage(button.dataset.page);
  });
});

// Following / For You tabs
document.querySelectorAll("[data-feed]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-feed]").forEach(tab => {
      tab.classList.remove("active");
    });

    button.classList.add("active");

    notify(
      button.dataset.feed === "foryou"
        ? "Showing the For You feed"
        : "Following feed is coming soon!"
    );
  });
});

// Initial setup
setPage("home");
