let data;
let galleryIndex = 0;
let galleryTimer;

let galleryPaused = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

const status = document.querySelector("#data-status");
const retry = document.querySelector("#retry");

const scheduleList = document.querySelector("#schedule-list");
const toddlerButton = document.querySelector("#toddler-btn");
const preschoolButton = document.querySelector("#preschool-btn");

const ageGroup = document.querySelector("#age-group");

const previous = document.querySelector("#prev");
const next = document.querySelector("#next");
const galleryImage = document.querySelector("#gallery-image");
const galleryCaption = document.querySelector("#gallery-caption");
const pauseGallery = document.querySelector("#pause-gallery");

// Load daycare information

async function loadData() {
  status.textContent = "Loading information...";
  retry.hidden = true;

  toddlerButton.disabled = true;
  preschoolButton.disabled = true;
  ageGroup.disabled = true;
  previous.disabled = true;
  next.disabled = true;
  pauseGallery.disabled = true;

  clearInterval(galleryTimer);

  try {
    const response = await fetch("data.json");

    if (!response.ok) {
      throw new Error("Unable to load data");
    }

    data = await response.json();

    showPrograms();
    showSchedule("toddlers");
    showGallery();
    showNews();
    showQuestions();

    toddlerButton.disabled = false;
    preschoolButton.disabled = false;
    ageGroup.disabled = false;
    previous.disabled = false;
    next.disabled = false;
    pauseGallery.disabled = false;

    status.textContent = "";

    startGallery();

  } catch (error) {
    status.textContent = "Unable to load daycare information.";
    retry.hidden = false;
  }
}

retry.addEventListener("click", loadData);

// Programs

function showPrograms() {
  const cards = document.querySelector("#program-cards");

  cards.innerHTML = "";

  data.programs.forEach(function (program) {
    const card = document.createElement("article");

    card.className = "tile";

    card.innerHTML = `
      <h3>${program.name}</h3>
      <strong>${program.age}</strong>
      <p>${program.description}</p>
    `;

    cards.appendChild(card);
  });
}

// Daily schedule

function showSchedule(id) {
  const program = data.programs.find(function (item) {
    return item.id === id;
  });

  scheduleList.innerHTML = "";

  program.schedule.forEach(function (item) {
    const row = document.createElement("li");

    row.innerHTML = `
      <strong>${item.time}</strong>
      <span>${item.activity}</span>
    `;

    scheduleList.appendChild(row);
  });

  toddlerButton.setAttribute("aria-pressed", id === "toddlers");
  preschoolButton.setAttribute("aria-pressed", id === "preschool");
}

toddlerButton.addEventListener("click", function () {
  showSchedule("toddlers");
});

preschoolButton.addEventListener("click", function () {
  showSchedule("preschool");
});

// Program finder

ageGroup.addEventListener("change", function () {
  const result = document.querySelector("#availability-result");

  const program = data.programs.find(function (item) {
    return item.id === ageGroup.value;
  });

  if (program) {
    result.textContent =
      program.name + " is the program for this age group.";
  } else {
    result.textContent = "";
  }
});

// Activity gallery

function showGallery() {
  const image = data.gallery[galleryIndex];

  galleryImage.src = image.image || image.src;
  galleryImage.alt = image.alt;
  galleryImage.hidden = false;

  galleryCaption.textContent = image.caption;

  document.querySelector("#gallery-count").textContent =
    (galleryIndex + 1) + " / " + data.gallery.length;

  galleryImage.classList.remove("gallery-fade");
  void galleryImage.offsetWidth;
  galleryImage.classList.add("gallery-fade");
}

function nextImage() {
  galleryIndex++;

  if (galleryIndex >= data.gallery.length) {
    galleryIndex = 0;
  }

  showGallery();
}

function startGallery() {
  clearInterval(galleryTimer);

  if (!galleryPaused) {
    galleryTimer = setInterval(nextImage, 5000);
  }
}

next.addEventListener("click", function () {
  nextImage();
  startGallery();
});

previous.addEventListener("click", function () {
  galleryIndex--;

  if (galleryIndex < 0) {
    galleryIndex = data.gallery.length - 1;
  }

  showGallery();
  startGallery();
});

if (galleryPaused) {
  pauseGallery.textContent = "Play";
  galleryCaption.setAttribute("aria-live", "polite");
}

pauseGallery.addEventListener("click", function () {
  galleryPaused = !galleryPaused;

  if (galleryPaused) {
    pauseGallery.textContent = "Play";
    galleryCaption.setAttribute("aria-live", "polite");
  } else {
    pauseGallery.textContent = "Pause";
    galleryCaption.setAttribute("aria-live", "off");
  }

  startGallery();
});

// News and family resources

function showNews() {
  const news = document.querySelector("#news");

  news.innerHTML = "";

  data.news.forEach(function (item) {
    const article = document.createElement("article");

    article.className = "tile";

    article.innerHTML = `
      <h3>${item.title}</h3>
      <p>${item.description}</p>
    `;

    news.appendChild(article);
  });
}

// Frequently asked questions

function showQuestions() {
  const questions = document.querySelector("#questions");

  questions.innerHTML = "";

  data.faq.forEach(function (item) {
    const question = document.createElement("details");

    question.innerHTML = `
      <summary>${item.question}</summary>
      <p>${item.answer}</p>
    `;

    questions.appendChild(question);
  });
}

// Calendar

const calendar = document.querySelector("#calendar");
const calendarDays = document.querySelector("#calendar-days");
const monthLabel = document.querySelector("#month-label");
const holidayStatus = document.querySelector("#holiday-status");

const previousMonth = document.querySelector("#prev-month");
const nextMonth = document.querySelector("#next-month");
const retryHolidays = document.querySelector("#retry-holidays");

const today = new Date();

let year = today.getFullYear();
let month = today.getMonth();
let selectedDate = "";

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return y + "-" + m + "-" + d;
}

// Retrieve saved visit dates

function getBookings() {
  const saved = localStorage.getItem("littleFernVisits");

  if (saved) {
    return JSON.parse(saved);
  }

  return [];
}

// Retrieve national holidays

async function getHolidays(year) {
  const response = await fetch(
    "https://nagerholidays.com/api/v4/Holidays/US/" + year
  );

  if (!response.ok) {
    throw new Error("Unable to load holidays");
  }

  const holidays = await response.json();

  const nationalHolidays = holidays.filter(function (holiday) {
    return holiday.nationalHoliday === true;
  });

  if (nationalHolidays.length === 0) {
    throw new Error("No national holidays returned");
  }

  return nationalHolidays.map(function (holiday) {
    return holiday.date;
  });
}

// Display calendar

async function showCalendar() {
  calendarDays.innerHTML = "";

  holidayStatus.textContent = "Loading holidays...";
  retryHolidays.hidden = true;

  previousMonth.disabled = true;
  nextMonth.disabled = true;

  const firstDay = new Date(year, month, 1);

  monthLabel.textContent = firstDay.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });

  try {
    const holidays = await getHolidays(year);
    const bookings = getBookings();

    const weekdays = [
      "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"
    ];

    weekdays.forEach(function (day) {
      const label = document.createElement("span");

      label.textContent = day;

      calendarDays.appendChild(label);
    });

    for (let i = 0; i < firstDay.getDay(); i++) {
      const empty = document.createElement("span");

      calendarDays.appendChild(empty);
    }

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateString = formatDate(date);

      const button = document.createElement("button");

      button.type = "button";
      button.textContent = day;

      if (dateString < formatDate(today)) {
        button.disabled = true;
        button.title = "Past date";

      } else if (bookings.includes(dateString)) {
        button.disabled = true;
        button.classList.add("booked");
        button.title = "Saved visit";

      } else if (holidays.includes(dateString)) {
        button.disabled = true;
        button.title = "Public holiday";

      } else if (date.getDay() === 0 || date.getDay() === 6) {
        button.disabled = true;
        button.title = "Weekend";
      }

      button.setAttribute(
        "aria-label",
        date.toLocaleDateString("en-US", {
          dateStyle: "full"
        }) + (button.title ? ", " + button.title : "")
      );

      button.addEventListener("click", function () {
        selectedDate = dateString;

        document.querySelector("#chosen-date").textContent =
          date.toLocaleDateString("en-US", {
            dateStyle: "full"
          });

        calendar.close();
      });

      calendarDays.appendChild(button);
    }

    holidayStatus.textContent =
      "Weekends and public holidays are unavailable.";

  } catch (error) {
    calendarDays.innerHTML = "";

    holidayStatus.textContent =
      "Unable to load calendar information. Please try again.";

    retryHolidays.hidden = false;
  }

  previousMonth.disabled =
    year === today.getFullYear() &&
    month === today.getMonth();

  nextMonth.disabled = false;
}

// Open and close calendar

document.querySelector("#open-calendar").addEventListener(
  "click",
  function () {
    calendar.showModal();

    if (!nextMonth.disabled) {
      showCalendar();
    }
  }
);

document.querySelector("#close-calendar").addEventListener(
  "click",
  function () {
    calendar.close();
  }
);

retryHolidays.addEventListener("click", showCalendar);

// Calendar navigation

previousMonth.addEventListener("click", function () {
  month--;

  if (month < 0) {
    month = 11;
    year--;
  }

  showCalendar();
});

nextMonth.addEventListener("click", function () {
  month++;

  if (month > 11) {
    month = 0;
    year++;
  }

  showCalendar();
});

// Message character counter

const message = document.querySelector("#message");
const characterCount = document.querySelector("#character-count");

message.addEventListener("input", function () {
  characterCount.textContent =
    message.value.length + " / 200 characters";
});

// Save visit date

const form = document.querySelector("#tour-form");
const confirmation = document.querySelector("#confirmation");

form.addEventListener("submit", function (event) {
  event.preventDefault();

  if (selectedDate === "") {
    confirmation.textContent = "Please choose a visit date.";
    return;
  }

  try {
    const bookings = getBookings();

    if (bookings.includes(selectedDate)) {
      confirmation.textContent =
        "This date has already been saved. Please choose another.";
      return;
    }

    if (selectedDate < formatDate(new Date())) {
      confirmation.textContent = "Please choose a future date.";
      return;
    }

    bookings.push(selectedDate);

    localStorage.setItem(
      "littleFernVisits",
      JSON.stringify(bookings)
    );

    confirmation.textContent =
      "Your preferred visit date has been saved on this device.";

    form.reset();

    selectedDate = "";

    document.querySelector("#chosen-date").textContent =
      "No date selected";

    characterCount.textContent = "0 / 200 characters";

  } catch (error) {
    confirmation.textContent =
      "Unable to save your visit date. Please try again.";
  }
});

loadData();
