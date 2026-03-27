function generateBanner() {
  let campaign = document.getElementById("campaign").value;
  let type = document.getElementById("type").value;
  let emotion = document.getElementById("emotion").value;

  let text = "";

  if (type === "sale") {
    text = "Big Sale on " + campaign + "!";
  } else if (type === "festival") {
    text = "Celebrate " + campaign + " with joy!";
  } else {
    text = "Join us for " + campaign + "!";
  }

  let color = "";
  if (emotion === "exciting") color = "orange";
  if (emotion === "professional") color = "blue";
  if (emotion === "urgent") color = "red";

  document.getElementById("output").innerHTML = `
    <div style="background:${color}; padding:20px; color:white; font-size:24px; border-radius:10px;">
      ${text}
    </div>
  `;
}