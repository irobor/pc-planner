
(() => {
  const modalElement = document.getElementById("addMarkModal");

  if (!modalElement) {
    return;
  }

  const form = modalElement.querySelector("form");
  const title = document.getElementById("addMarkModalLabel");
  const submitButton = form?.querySelector('button[type="submit"]');
  const addButton = document.querySelector(
    '[data-bs-target="#addMarkModal"]'
  );

  if (!form || !title || !submitButton) {
    return;
  }

  const codeInput = form.querySelector("#mark-code");
  const nameInput = form.querySelector("#mark-name");
  const stageSelect = form.querySelector("#mark-stage");
  const bureauCheckboxes = form.querySelectorAll(
    'input[name="bureau_ids"]'
  );
  // Исходные значения нужны, чтобы не разрешать пустое сохранение.
  let originalValues = null;

  function getFormValues() {
    return {
      code: codeInput.value,
      name: nameInput.value,
      stageId: stageSelect.value,
      bureauIds: Array.from(bureauCheckboxes)
        .filter((checkbox) => checkbox.checked)
        .map((checkbox) => checkbox.value)
        .sort(),
    };
  }

  function updateSubmitButton() {
    if (originalValues === null) {
      return;
    }

    // Сравниваем весь набор полей, включая конкретные выбранные бюро.
    const currentValues = getFormValues();

    submitButton.disabled =
      JSON.stringify(currentValues) === JSON.stringify(originalValues);
  }
  // Явно сбрасываем форму и состояние редактирования, чтобы после отмены
  // или ошибки редактирования окно создания всегда открывалось пустым.
  function resetForAdd() {
    form.reset();

    codeInput.value = "";
    nameInput.value = "";
    stageSelect.value = "";

    bureauCheckboxes.forEach((checkbox) => {
      checkbox.checked = false;
      delete checkbox.dataset.used;
    });

    // В режиме создания сравнение с исходной маркой не применяется.
    originalValues = null;

    // Возвращаем адрес POST-маршрута создания марки.
    form.action = "/admin/marks";

    title.textContent = "Добавить марку";
    submitButton.textContent = "Добавить марку";
    submitButton.disabled = false;
  }

  addButton?.addEventListener("click", resetForAdd);

  // Используем делегирование, чтобы обработчик работал для всех строк таблицы.
  document.addEventListener("click", (event) => {
    const button = event.target.closest('[data-action="edit-mark"]');

    if (!button) {
      return;
    }

    const bureauIds = new Set(
      JSON.parse(button.dataset.bureauIds || "[]").map(String)
    );

    const usedBureauIds = new Set(
      JSON.parse(button.dataset.usedBureauIds || "[]").map(String)
    );

    // Для редактирования используем маршрут с ID выбранной марки.
    form.action = `/admin/marks/${button.dataset.markId}`;
    codeInput.value = button.dataset.markCode || "";
    nameInput.value = button.dataset.markName || "";
    stageSelect.value = button.dataset.stageId || "";

    bureauCheckboxes.forEach((checkbox) => {
      const bureauId = checkbox.value;

      checkbox.checked = bureauIds.has(bureauId);
      checkbox.dataset.used = usedBureauIds.has(bureauId)
        ? "true"
        : "false";
    });

    title.textContent = "Редактировать марку";
    submitButton.textContent = "Сохранить изменения";

    // Запоминаем исходное состояние после заполнения всех полей.
    originalValues = getFormValues();
    updateSubmitButton();

    bootstrap.Modal.getOrCreateInstance(modalElement).show();
  });

  // Используемые связи нельзя снять, но checkbox остаётся включённым:
  // disabled-поля браузер не отправляет вместе с формой.
  // Изменение стадии или бюро влияет на доступность сохранения.
  modalElement.addEventListener("change", (event) => {
    const checkbox = event.target;

    if (
      checkbox.matches('input[name="bureau_ids"]') &&
      checkbox.dataset.used === "true" &&
      !checkbox.checked
    ) {
      // Используемую связь нельзя снять.
      checkbox.checked = true;
    }

    updateSubmitButton();
  });

  
  // Отслеживаем ввод текста, чтобы кнопка реагировала сразу.
  form.addEventListener("input", updateSubmitButton);

  // Открываем модалку после DOMContentLoaded, чтобы дождаться готовности
  // дерева элементов и скриптов к моменту вызова bootstrap.Modal.
  function reopenModalIfNeeded() {
    if (modalElement.dataset.reopenOnLoad === "true") {
      bootstrap.Modal.getOrCreateInstance(modalElement).show();
    }
  }

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", reopenModalIfNeeded);
  } else {
    reopenModalIfNeeded();
  }

  const deleteModalElement = document.getElementById("deleteMarkModal");
  const deleteForm = deleteModalElement?.querySelector("#deleteMarkForm");
  const deleteMarkCode = deleteModalElement?.querySelector("#deleteMarkCode");
  const deleteMarkName = deleteModalElement?.querySelector("#deleteMarkName");
  const deleteMarkStage = deleteModalElement?.querySelector("#deleteMarkStage");
  const confirmDeleteCheckbox = deleteModalElement?.querySelector(
    "#confirmDeleteMarkCheckbox"
  );
  const deleteSubmitButton = deleteModalElement?.querySelector(
    "#deleteMarkSubmitButton"
  );

  // Подставляем данные выбранной марки в одно общее окно подтверждения,
  // чтобы не плодить отдельную форму в каждой строке таблицы.
  if (deleteModalElement && deleteForm) {
    document.addEventListener("click", (event) => {
      const deleteButton = event.target.closest('[data-action="delete-mark"]');

      if (!deleteButton) {
        return;
      }

      if (deleteMarkCode) {
        deleteMarkCode.textContent = deleteButton.dataset.markCode || "";
      }
      if (deleteMarkName) {
        deleteMarkName.textContent = deleteButton.dataset.markName || "";
      }
      if (deleteMarkStage) {
        deleteMarkStage.textContent = deleteButton.dataset.stageName || "";
      }

      // При каждом открытии сбрасываем подтверждение и блокируем кнопку удаления,
      // чтобы исключить случайное удаление по двойному клику или нажатию Enter.
      if (confirmDeleteCheckbox) {
        confirmDeleteCheckbox.checked = false;
      }
      if (deleteSubmitButton) {
        deleteSubmitButton.disabled = Boolean(confirmDeleteCheckbox);
      }

      deleteForm.action = `/admin/marks/${deleteButton.dataset.markId}/delete`;
      bootstrap.Modal.getOrCreateInstance(deleteModalElement).show();
    });

    confirmDeleteCheckbox?.addEventListener("change", () => {
      if (deleteSubmitButton) {
        deleteSubmitButton.disabled = !confirmDeleteCheckbox.checked;
      }
    });

    // Дополнительная защита на случай программного или клавиатурного submit
    // без установленного флажка подтверждения.
    deleteForm.addEventListener("submit", (event) => {
      if (confirmDeleteCheckbox && !confirmDeleteCheckbox.checked) {
        event.preventDefault();
        if (deleteSubmitButton) {
          deleteSubmitButton.disabled = true;
        }
      }
    });
  }
})();

