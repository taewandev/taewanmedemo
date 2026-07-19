// ==========================================================================
// 이력서 페이지 인터랙션
//   1) 다크모드 토글 (localStorage 저장)
//   2) 스크롤 페이드인 (IntersectionObserver)
//   3) 맨 위로 버튼
// 스무스 스크롤은 CSS(scroll-behavior)와 html의 scroll-smooth 클래스로 처리한다.
// ==========================================================================

(function () {
  "use strict";

  // ---- 1) 다크모드 토글 -------------------------------------------------
  // 초기 클래스는 <head>의 인라인 스크립트가 이미 반영했다(깜빡임 방지).
  // 여기서는 버튼 클릭에 따라 토글하고 localStorage에 저장만 한다.
  const themeToggle = document.getElementById("theme-toggle");

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      const isDark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("theme", isDark ? "dark" : "light");
    });
  }

  // ---- 2) 스크롤 페이드인 ----------------------------------------------
  // .reveal 요소가 뷰포트에 들어오면 .is-visible을 붙여 애니메이션을 트리거한다.
  const revealItems = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window && revealItems.length > 0) {
    const observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target); // 한 번만 실행
          }
        });
      },
      { threshold: 0.15 }
    );

    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    // IntersectionObserver 미지원 환경: 그냥 모두 보이게 한다.
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  }

  // ---- 3) 맨 위로 버튼 --------------------------------------------------
  const toTop = document.getElementById("to-top");

  if (toTop) {
    const TOGGLE_AT = 400; // 이 스크롤 위치를 넘으면 버튼 노출

    const updateToTop = function () {
      const show = window.scrollY > TOGGLE_AT;
      toTop.classList.toggle("opacity-0", !show);
      toTop.classList.toggle("pointer-events-none", !show);
    };

    window.addEventListener("scroll", updateToTop, { passive: true });
    updateToTop(); // 초기 상태 반영

    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
})();
