// ==========================================================================
// Todo 앱 로직
//   - 단일 데이터 원천: todos 배열, 렌더는 배열을 그대로 따라간다.
//   - 상태 저장: localStorage("todos"), 다크모드는 localStorage("theme")
//   - 이벤트 위임: <ul>에 리스너 하나로 토글/삭제/수정 처리
// ==========================================================================

(function () {
  "use strict";

  // ---- 상태 -------------------------------------------------------------
  var STORAGE_KEY = "todos";
  var todos = load(); // [{ id, text, done, createdAt }]
  var filter = "all"; // "all" | "active" | "done"

  // ---- DOM --------------------------------------------------------------
  var form = document.getElementById("todo-form");
  var input = document.getElementById("todo-input");
  var list = document.getElementById("todo-list");
  var emptyMsg = document.getElementById("empty-msg");
  var remaining = document.getElementById("remaining");
  var filters = document.getElementById("filters");
  var clearBtn = document.getElementById("clear-completed");
  var themeToggle = document.getElementById("theme-toggle");

  // ---- 저장/로드 --------------------------------------------------------
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return []; // 손상된 데이터는 무시하고 빈 목록으로 시작
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }

  // ---- CRUD -------------------------------------------------------------
  function addTodo(text) {
    var trimmed = text.trim();
    if (!trimmed) return; // 빈 입력 무시
    todos.push({
      id: crypto.randomUUID(),
      text: trimmed,
      done: false,
      createdAt: Date.now(),
    });
    save();
    render();
  }

  function toggleTodo(id) {
    var t = findTodo(id);
    if (t) {
      t.done = !t.done;
      save();
      render();
    }
  }

  function editTodo(id, text) {
    var t = findTodo(id);
    if (!t) return;
    var trimmed = text.trim();
    if (trimmed) {
      t.text = trimmed; // 내용이 있으면 갱신
    }
    // 빈 값이면 기존 텍스트 유지, 어느 쪽이든 다시 렌더
    save();
    render();
  }

  function deleteTodo(id) {
    todos = todos.filter(function (t) {
      return t.id !== id;
    });
    save();
    render();
  }

  function clearCompleted() {
    todos = todos.filter(function (t) {
      return !t.done;
    });
    save();
    render();
  }

  function findTodo(id) {
    return todos.find(function (t) {
      return t.id === id;
    });
  }

  // ---- 렌더 -------------------------------------------------------------
  function visibleTodos() {
    var arr = todos.filter(function (t) {
      if (filter === "active") return !t.done;
      if (filter === "done") return t.done;
      return true;
    });
    // 미완료 우선, 그 안에서 최신순
    return arr.slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return b.createdAt - a.createdAt;
    });
  }

  function render() {
    var items = visibleTodos();
    list.innerHTML = "";

    items.forEach(function (t) {
      list.appendChild(createItem(t));
    });

    // 빈 목록 안내: 전체가 비었을 때만
    emptyMsg.classList.toggle("hidden", todos.length !== 0);

    // 남은 개수 카운트 (미완료 기준)
    var left = todos.filter(function (t) {
      return !t.done;
    }).length;
    remaining.textContent = left + "개 남음";

    // 필터 버튼 활성 표시
    var btns = filters.querySelectorAll(".filter-btn");
    btns.forEach(function (b) {
      b.classList.toggle("is-active", b.getAttribute("data-filter") === filter);
    });
  }

  function createItem(t) {
    var li = document.createElement("li");
    li.className =
      "todo-item flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-800" +
      (t.done ? " done" : "");
    li.setAttribute("data-id", t.id);

    // 완료 체크박스
    var checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = t.done;
    checkbox.className = "h-5 w-5 shrink-0 cursor-pointer accent-brand";
    checkbox.setAttribute("data-action", "toggle");

    // 텍스트 (더블클릭 시 인라인 수정)
    var span = document.createElement("span");
    span.className = "todo-text flex-1 cursor-pointer break-words";
    span.textContent = t.text;
    span.title = "더블클릭하여 수정";

    // 삭제 버튼
    var del = document.createElement("button");
    del.type = "button";
    del.className =
      "shrink-0 rounded px-2 py-1 text-gray-400 transition hover:text-red-500";
    del.textContent = "✕";
    del.setAttribute("aria-label", "삭제");
    del.setAttribute("data-action", "delete");

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(del);
    return li;
  }

  // ---- 인라인 수정 ------------------------------------------------------
  function startEdit(id, span) {
    var t = findTodo(id);
    if (!t) return;

    var editInput = document.createElement("input");
    editInput.type = "text";
    editInput.value = t.text;
    editInput.maxLength = 200;
    editInput.className = "todo-edit flex-1";

    span.replaceWith(editInput);
    editInput.focus();
    editInput.setSelectionRange(editInput.value.length, editInput.value.length);

    var committed = false;
    function commit() {
      if (committed) return;
      committed = true;
      editTodo(id, editInput.value);
    }

    editInput.addEventListener("blur", commit);
    editInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        committed = true; // 취소: 저장 없이 원래대로
        render();
      }
    });
  }

  // ---- 이벤트 -----------------------------------------------------------
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    addTodo(input.value);
    input.value = "";
    input.focus();
  });

  // <ul> 이벤트 위임: 토글/삭제
  list.addEventListener("click", function (e) {
    var li = e.target.closest(".todo-item");
    if (!li) return;
    var id = li.getAttribute("data-id");
    var action = e.target.getAttribute("data-action");

    if (action === "toggle") {
      toggleTodo(id);
    } else if (action === "delete") {
      deleteTodo(id);
    }
  });

  // 텍스트 더블클릭 → 인라인 수정
  list.addEventListener("dblclick", function (e) {
    if (!e.target.classList.contains("todo-text")) return;
    var li = e.target.closest(".todo-item");
    if (!li) return;
    startEdit(li.getAttribute("data-id"), e.target);
  });

  // 필터 버튼
  filters.addEventListener("click", function (e) {
    var btn = e.target.closest(".filter-btn");
    if (!btn) return;
    filter = btn.getAttribute("data-filter");
    render();
  });

  // 완료 항목 비우기
  clearBtn.addEventListener("click", clearCompleted);

  // 다크모드 토글 (초기 클래스는 <head> 인라인 스크립트가 이미 반영)
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var isDark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("theme", isDark ? "dark" : "light");
    });
  }

  // ---- 초기 렌더 --------------------------------------------------------
  render();
})();
