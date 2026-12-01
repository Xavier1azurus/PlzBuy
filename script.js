

const feed = document.getElementById("feed");

let activeCard = null;
let savedWishes = new Set();
let wishCount = 0;

// Open and close windows
function openModal(id) {
  document.getElementById(id).classList.add("show");
}

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.close).classList.remove("show");
  });
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.remove("show");
    }
  });
});

// Upload buttons
document.getElementById("uploadTop").addEventListener("click", () => {
  openModal("uploadModal");
});

document.getElementById("uploadBottom").addEventListener("click", () => {
  openModal("uploadModal");
});

// Like and save
function setupCard(card) {
  const like = card.querySelector(".like-button");
  const save = card.querySelector(".save-button");
  const comment = card.querySelector(".comment-button");
  const share = card.querySelector(".share-button");
  const buy = card.querySelector(".buy-button");
  const contribute = card.querySelector(".contribute-button");

  like.addEventListener("click", () => {
    like.classList.toggle("liked");
    like.querySelector("span").textContent =
      like.classList.contains("liked") ? "♥" : "♡";
  });

  save.addEventListener("click", () => {
    save.classList.toggle("saved");

    const title = card.querySelector("h2").textContent;

    if (save.classList.contains("saved")) {
      savedWishes.add(card);
      save.querySelector("small").textContent = "Saved";
    } else {
      savedWishes.delete(card);
      save.querySelector("small").textContent = "Save";
    }
  });

  comment.addEventListener("click", () => {
    activeCard = card;
    document.getElementById("commentsList").replaceChildren();

    const comments = card.dataset.comments
      ? JSON.parse(card.dataset.comments)
      : [];

    comments.forEach(addCommentToWindow);

    openModal("commentsModal");
  });

  share.addEventListener("click", async () => {
    const title = card.querySelector("h2").textContent;

    try {
      await navigator.clipboard.writeText(
        `${title} - Check it out on PLZ BUY!`
      );
      share.querySelector("small").textContent = "Copied!";
    } catch {
      alert("Share this wish with your friends!");
    }
  });

  buy.addEventListener("click", () => {
    alert(
      "BUY THIS selected! This is a demo. Real purchases will be added with a secure payment system."
    );
  });

  contribute.addEventListener("click", () => {
    activeCard = card;
    document.getElementById("contributionAmount").value = "";
    openModal("contributeModal");
  });
}

// Set up existing wishes
document.querySelectorAll(".wish-card").forEach(setupCard);

// Comments
function addCommentToWindow(comment) {
  const item = document.createElement("div");
  item.className = "comment";
  item.textContent = comment;
  document.getElementById("commentsList").appendChild(item);
}

document.getElementById("commentForm").addEventListener("submit", event => {
  event.preventDefault();

  const input = document.getElementById("commentInput");
  const message = input.value.trim();

  if (!message || !activeCard) return;

  const comments = activeCard.dataset.comments
    ? JSON.parse(activeCard.dataset.comments)
    : [];

  comments.push(message);
  activeCard.dataset.comments = JSON.stringify(comments);

  addCommentToWindow(message);
  input.value = "";
});

// Contributions (demo only)
document.getElementById("confirmContribution").addEventListener("click", () => {
  const amount = Number(
    document.getElementById("contributionAmount").value
  );

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Please enter a valid amount.");
    return;
  }

  alert(
    `You selected a $${amount.toFixed(2)} contribution. No payment has been made.`
  );

  document.getElementById("contributeModal").classList.remove("show");
});

// Create a wish
document.getElementById("wishForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = document.getElementById("wishTitle").value.trim();
  const price = Number(document.getElementById("wishPrice").value);
  const description = document.getElementById("wishDescription").value.trim();
  const file = document.getElementById("wishMedia").files[0];

  if (!title || !Number.isFinite(price) || price <= 0) {
    alert("Please enter a wish and a valid price.");
    return;
  }

  const card = document.createElement("article");
  card.className = "wish-card";

  const media = document.createElement("div");
  media.className = "wish-media";

  if (file) {
    const url = URL.createObjectURL(file);
    const element = document.createElement(
      file.type.startsWith("video/") ? "video" : "img"
    );

    element.src = url;

    if (element.tagName === "VIDEO") {
      element.controls = true;
      element.autoplay = true;
      element.loop = true;
      element.muted = true;
      element.playsInline = true;
    } else {
      element.alt = title;
    }

    media.appendChild(element);
  } else {
    media.style.background = "linear-gradient(135deg, #28203e, #111)";
  }

  const info = document.createElement("div");
  info.className = "wish-info";

  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = "NEW WISH";

  const heading = document.createElement("h2");
  heading.textContent = title;

  const username = document.createElement("p");
  username.textContent = "@newuser";

  const progressInfo = document.createElement("div");
  progressInfo.className = "progress-info";

  const raised = document.createElement("strong");
  raised.textContent = "$0 raised";

  const goal = document.createElement("span");
  goal.textContent = `of $${price.toFixed(2)}`;

  progressInfo.append(raised, goal);

  const progress = document.createElement("div");
  progress.className = "progress";

  const bar = document.createElement("div");
  bar.style.width = "0%";
  progress.appendChild(bar);

  const desc = document.createElement("p");
  desc.className = "wish-description";
  desc.textContent = description;

  const actions = document.createElement("div");
  actions.className = "wish-buttons";

  const buy = document.createElement("button");
  buy.className = "buy-button";
  buy.textContent = "BUY THIS";

  const contribute = document.createElement("button");
  contribute.className = "contribute-button";
  contribute.textContent = "CONTRIBUTE";

  actions.append(buy, contribute);
  info.append(tag, heading, username, progressInfo, progress, desc, actions);
  media.appendChild(info);

  const social = document.createElement("div");
  social.className = "social-actions";

  const socialButtons = [
    ["like-button", "♡", "Like"],
    ["save-button", "🔖", "Save"],
    ["comment-button", "💬", "Comment"],
    ["share-button", "↗", "Share"]
  ];

  socialButtons.forEach(([className, symbol, label]) => {
    const button = document.createElement("button");
    button.className = `social-button ${className}`;

    const icon = document.createElement("span");
    icon.textContent = symbol;

    const small = document.createElement("small");
    small.textContent = label;

    button.append(icon, small);
    social.appendChild(button);
  });

  card.append(media, social);

  feed.prepend(card);
  setupCard(card);

  card.scrollIntoView({ behavior: "smooth" });

  document.getElementById("wishForm").reset();
  document.getElementById("uploadModal").classList.remove("show");

  wishCount++;
  alert("Your wish has been posted!");
});

// Submit wish form
document.getElementById("wishForm").addEventListener("reset", () => {
  // Keep the form ready for the next wish.
});

// Bottom navigation
document.querySelectorAll(".nav-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-button").forEach(nav => {
      nav.classList.remove("active");
    });

    button.classList.add("active");

    const page = button.dataset.page;

    if (page === "saved") {
      document.querySelectorAll(".wish-card").forEach(card => {
        card.style.display = savedWishes.has(card) ? "block" : "none";
      });
    } else if (page === "home" || page === "discover") {
      document.querySelectorAll(".wish-card").forEach(card => {
        card.style.display = "block";
      });

      if (page === "home") {
        feed.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else if (page === "profile") {
      alert("Your PLZ BUY profile is coming soon!");
    }
  });
});
