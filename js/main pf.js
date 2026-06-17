const buttons = document.querySelectorAll(".side-btn");

buttons.forEach(btn=>{
btn.onclick = function(){
buttons.forEach(b=>b.classList.remove("active"));
this.classList.add("active");
}
});





// main tabs
const tabButtons = document.querySelectorAll(".tab-btn");
const tabSections = document.querySelectorAll(".tab-section");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", function () {
    tabButtons.forEach((item) => item.classList.remove("active"));
    tabSections.forEach((section) => section.classList.remove("active"));

    this.classList.add("active");
    document.getElementById(this.dataset.target).classList.add("active");
  });
});

// runway accordion
const runwayToggle = document.getElementById("runwayToggle");
const runwayBody = document.getElementById("runwayBody");

runwayToggle.addEventListener("click", function () {
  if (runwayBody.style.display === "none") {
    runwayBody.style.display = "block";
  } else {
    runwayBody.style.display = "none";
  }
});

// favorites
const favButtons = document.querySelectorAll(".fav-btn, .search-star");

favButtons.forEach((btn) => {
  btn.addEventListener("click", function () {
    this.classList.toggle("active");
    this.textContent = this.classList.contains("active") ? "★" : "☆";
  });
});

// weather tabs
const weatherButtons = document.querySelectorAll(".weather-btn");

weatherButtons.forEach((btn) => {
  btn.addEventListener("click", function () {
    weatherButtons.forEach((item) => item.classList.remove("active"));
    this.classList.add("active");
  });
});