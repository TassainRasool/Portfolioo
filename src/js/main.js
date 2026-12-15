(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------------------------------------------------------
     Full-screen menu
     --------------------------------------------------------- */

  const menu = document.getElementById("menu");
  const openBtn = document.querySelector(".menu-btn");
  const closeBtn = document.querySelector(".menu-close");
  let lastFocusedElement = null;

  const focusableInMenu = () =>
    Array.from(menu.querySelectorAll('a[href], button:not([disabled])')).filter(
      (el) => el.offsetParent !== null
    );

  const openMenu = () => {
    if (!menu || !openBtn) return;
    lastFocusedElement = document.activeElement;
    menu.inert = false;
    menu.removeAttribute("inert");
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    openBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  };

  const closeMenu = ({ restoreFocus = true } = {}) => {
    if (!menu || !menu.classList.contains("is-open")) return;
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    menu.inert = true;
    if (openBtn) openBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
    if (restoreFocus) {
      const last = lastFocusedElement;
      const target = last && last !== document.body && typeof last.focus === "function" ? last : openBtn;
      if (target) target.focus({ preventScroll: true });
    }
  };

  if (menu && openBtn) {
    openBtn.addEventListener("click", openMenu);
    if (closeBtn) closeBtn.addEventListener("click", () => closeMenu());

    menu.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", () => closeMenu({ restoreFocus: false }));
    });

    document.addEventListener("keydown", (event) => {
      if (!menu.classList.contains("is-open")) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }

      if (event.key !== "Tab") return;

      const focusables = focusableInMenu();
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* ---------------------------------------------------------
     Scroll reveals
     --------------------------------------------------------- */

  const revealElements = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window) || reduceMotion.matches) {
    revealElements.forEach((el) => el.classList.add("in-view"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -7% 0px" }
    );

    revealElements.forEach((el) => observer.observe(el));
  }

  /* ---------------------------------------------------------
     Hero parallax
     --------------------------------------------------------- */

  const hero = document.querySelector(".hero");

  if (hero && !reduceMotion.matches) {
    let frame = null;
    let pointerX = 0;
    let pointerY = 0;

    const render = () => {
      hero.style.setProperty("--mx", pointerX.toFixed(3));
      hero.style.setProperty("--my", pointerY.toFixed(3));
      frame = null;
    };

    hero.addEventListener("pointermove", (event) => {
      const rect = hero.getBoundingClientRect();
      pointerX = (event.clientX - rect.left) / rect.width - 0.5;
      pointerY = (event.clientY - rect.top) / rect.height - 0.5;
      if (!frame) frame = requestAnimationFrame(render);
    });

    hero.addEventListener("pointerleave", () => {
      pointerX = 0;
      pointerY = 0;
      if (!frame) frame = requestAnimationFrame(render);
    });
  }

  /* ---------------------------------------------------------
     Local clock in menu (India)
     --------------------------------------------------------- */

  const timeElement = document.getElementById("menuTime");

  if (timeElement) {
    const timeFormat = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      hourCycle: "h23",
    });

    const updateClock = () => {
      timeElement.textContent = `${timeFormat.format(new Date())} IST`;
    };

    updateClock();
    window.setInterval(updateClock, 30_000);
  }

  /* ---------------------------------------------------------
     Playground — particles + doodle wall
     --------------------------------------------------------- */

  const playRoot = document.getElementById("play");

  if (playRoot) {
    const tabs = Array.from(playRoot.querySelectorAll("[data-play-tab]"));
    const panels = Array.from(playRoot.querySelectorAll("[data-play-panel]"));
    const state = { pInit: false, dInit: false, pColor: "#e84b1b", dColor: "#e84b1b" };
    const CW = 800;
    const CH = 360;

    const hexToRgba = (hex, alpha) => {
      const value = parseInt(hex.replace("#", ""), 16);
      const r = (value >> 16) & 255;
      const g = (value >> 8) & 255;
      const b = value & 255;
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    const setupCanvas = (canvas) => {
      canvas.width = CW;
      canvas.height = CH;
      return canvas.getContext("2d");
    };

    /* ---- particles ---- */

    const initParticles = () => {
      if (state.pInit) return;
      state.pInit = true;

      const canvas = document.getElementById("cv-particles");
      if (!canvas) return;
      const ctx = setupCanvas(canvas);
      const pointer = { x: -999, y: -999 };
      const points = [];

      for (let i = 0; i < 90; i += 1) {
        points.push({
          x: Math.random() * CW,
          y: Math.random() * CH,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          r: 2 + Math.random() * 2,
        });
      }

      canvas.addEventListener("pointermove", (event) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = (event.clientX - rect.left) * (CW / rect.width);
        pointer.y = (event.clientY - rect.top) * (CH / rect.height);
      });

      canvas.addEventListener("pointerleave", () => {
        pointer.x = -999;
        pointer.y = -999;
      });

      let onScreen = true;
      const panel = document.getElementById("panel-particles");

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(
          (entries) => {
            onScreen = entries[0].isIntersecting;
          },
          { threshold: 0 }
        ).observe(canvas);
      }

      const loop = () => {
        const paused = !reduceMotion.matches && (!onScreen || (panel && !panel.classList.contains("is-active")));
        if (paused) {
          requestAnimationFrame(loop);
          return;
        }

        ctx.clearRect(0, 0, CW, CH);

        points.forEach((point) => {
          const dx = pointer.x - point.x;
          const dy = pointer.y - point.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 130) {
            point.vx += (dx / distance) * 0.4;
            point.vy += (dy / distance) * 0.4;
          }

          point.vx *= 0.96;
          point.vy *= 0.96;
          point.x += point.vx;
          point.y += point.vy;

          if (point.x < 0) point.x = CW;
          if (point.x > CW) point.x = 0;
          if (point.y < 0) point.y = CH;
          if (point.y > CH) point.y = 0;
        });

        points.forEach((a, i) => {
          points.slice(i + 1).forEach((b) => {
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 100) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = hexToRgba(state.pColor, (1 - distance / 100) * 0.52);
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          });
        });

        points.forEach((point) => {
          ctx.beginPath();
          ctx.arc(point.x, point.y, point.r, 0, Math.PI * 2);
          ctx.fillStyle = state.pColor;
          ctx.fill();
        });

        if (!reduceMotion.matches) requestAnimationFrame(loop);
      };

      state.pDraw = loop;
      loop();
    };

    /* ---- doodle ---- */

    const initDoodle = () => {
      if (state.dInit) return;
      state.dInit = true;

      const canvas = document.getElementById("cv-doodle");
      if (!canvas) return;
      const ctx = setupCanvas(canvas);
      const paintBackground = () => {
        ctx.fillStyle = "#150106";
        ctx.fillRect(0, 0, CW, CH);

        ctx.fillStyle = "rgba(255, 243, 230, 0.075)";
        for (let x = 16; x < CW; x += 22) {
          for (let y = 16; y < CH; y += 22) {
            ctx.beginPath();
            ctx.arc(x, y, 1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };
      paintBackground();

      let drawing = false;
      let last = null;

      const position = (event) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: (event.clientX - rect.left) * (CW / rect.width),
          y: (event.clientY - rect.top) * (CH / rect.height),
        };
      };

      canvas.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        drawing = true;
        last = position(event);
        if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
      });

      canvas.addEventListener("pointermove", (event) => {
        if (!drawing) return;
        const point = position(event);
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(point.x, point.y);
        ctx.strokeStyle = state.dColor;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
        last = point;
      });

      const stop = () => {
        drawing = false;
        last = null;
      };

      canvas.addEventListener("pointerup", stop);
      canvas.addEventListener("pointercancel", stop);
      canvas.addEventListener("pointerleave", stop);

      const clearBtn = playRoot.querySelector("[data-doodle-clear]");
      const saveBtn = playRoot.querySelector("[data-doodle-save]");

      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          ctx.clearRect(0, 0, CW, CH);
          paintBackground();
        });
      }

      if (saveBtn) {
        saveBtn.addEventListener("click", () => {
          const link = document.createElement("a");
          link.download = "tassain-doodle.png";
          link.href = canvas.toDataURL("image/png");
          link.click();
        });
      }
    };

    /* ---- colour swatches ---- */

    panels.forEach((panel) => {
      const name = panel.dataset.playPanel;
      panel.querySelectorAll(".swatch").forEach((swatch) => {
        swatch.setAttribute("aria-pressed", swatch.classList.contains("is-active") ? "true" : "false");

        swatch.addEventListener("click", () => {
          panel.querySelectorAll(".swatch").forEach((item) => {
            item.classList.remove("is-active");
            item.setAttribute("aria-pressed", "false");
          });
          swatch.classList.add("is-active");
          swatch.setAttribute("aria-pressed", "true");
          const color = swatch.dataset.color;
          if (!color) return;
          if (name === "particles") {
            state.pColor = color;
            if (reduceMotion.matches && state.pDraw) state.pDraw();
          }
          if (name === "doodle") state.dColor = color;
        });
      });
    });

    /* ---- tabs ---- */

    const showPanel = (name) => {
      tabs.forEach((tab) => {
        const active = tab.dataset.playTab === name;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      });

      panels.forEach((panel) => {
        panel.classList.toggle("is-active", panel.dataset.playPanel === name);
      });

      if (name === "particles") initParticles();
      if (name === "doodle") initDoodle();
    };

    tabs.forEach((tab, index) => {
      tab.tabIndex = index === 0 ? 0 : -1;

      tab.addEventListener("click", () => {
        tabs.forEach((item) => {
          item.tabIndex = item === tab ? 0 : -1;
        });
        showPanel(tab.dataset.playTab);
      });

      tab.addEventListener("keydown", (event) => {
        if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
        event.preventDefault();

        let next = index;
        if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = tabs.length - 1;

        tabs.forEach((item, i) => {
          item.tabIndex = i === next ? 0 : -1;
        });
        showPanel(tabs[next].dataset.playTab);
        tabs[next].focus();
      });
    });

    initParticles();
  }

  /* ---------------------------------------------------------
     Toolkit rows — particle burst on hover out
     --------------------------------------------------------- */

  const skillRows = document.querySelectorAll(".skill-row");

  if (skillRows.length && window.PointerEvent) {
    const canvas = document.createElement("canvas");
    canvas.className = "burst-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    const colors = ["#fff3e6", "#fff3e6", "#f9a825", "#ffb07a", "#ff5b25"];
    const particles = [];
    let dpr = 1;
    let rafId = null;
    let lastTime = 0;

    const sizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const particle = particles[i];
        particle.life += dt;

        if (particle.life >= particle.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        particle.vy += 240 * dt;
        particle.vx *= 0.985;
        particle.vy *= 0.992;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;

        const progress = particle.life / particle.maxLife;
        ctx.globalAlpha = (1 - progress) * particle.opacity;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * (1 - progress * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (particles.length) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    const burst = (rect) => {
      for (let i = 0; i < 46; i += 1) {
        particles.push({
          x: rect.left + Math.random() * rect.width,
          y: rect.top + rect.height * (0.2 + Math.random() * 0.8),
          vx: (Math.random() - 0.5) * 34,
          vy: -26 - Math.random() * 78,
          size: 1.2 + Math.random() * 2.6,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.5,
          color: colors[Math.floor(Math.random() * colors.length)],
          opacity: 0.55 + Math.random() * 0.45,
        });
      }

      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    sizeCanvas();
    window.addEventListener("resize", sizeCanvas);

    skillRows.forEach((row) => {
      row.addEventListener("pointerleave", (event) => {
        if (event.pointerType && event.pointerType !== "mouse") return;
        if (reduceMotion.matches) return;
        burst(row.getBoundingClientRect());
      });
    });
  }
})();
