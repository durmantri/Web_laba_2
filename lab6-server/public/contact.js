const form = document.querySelector("#contact-form");
const status = document.querySelector("#form-status");

form.addEventListener("submit", async function (event) {
  event.preventDefault();

  // Отримання значення форми
  const formData = Object.fromEntries(new FormData(form).entries());

  // Перетворення rating
  formData.rating = Number(formData.rating);

  try {
    // Надсилання POST-запиту
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    });

    // Відповідь
    const result = await response.json();

    if (!response.ok) {
      status.textContent = result.error;
      return;
    }

    // Успішна відповідь
    status.textContent = result.message;

    // Очищення форми
    form.reset();
  } catch (error) {
    status.textContent = "Помилка з'єднання із сервером.";
    console.error(error);
  }
});
