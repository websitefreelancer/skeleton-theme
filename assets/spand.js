/**
 * SPAND Theme — Primary JavaScript Entry Point
 * Vanilla JS + GSAP ScrollTrigger integration, Shopify Theme Editor compatible.
 */
(function () {
  'use strict';

  var sectionObservers = new WeakMap();
  var sectionControllers = new WeakMap();
  var sectionGsapContexts = new WeakMap();
  var reducedMotionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  /**
   * Determine whether motion/reveal animations should be disabled.
   * @returns {boolean}
   */
  function isReducedMotion() {
    var root = document.documentElement;
    if (
      root.dataset.spandReduceMotion === 'true' ||
      root.dataset.spandAnimations === 'false'
    ) {
      return true;
    }

    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  /**
   * Reveal all revealable elements within a container immediately.
   * @param {Document|Element} root
   */
  function revealAll(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    var items = root.querySelectorAll('[data-spand-reveal]');
    for (var i = 0; i < items.length; i += 1) {
      items[i].classList.add('is-revealed');
    }
  }

  /**
   * Initialize IntersectionObserver reveal animations for a container.
   * @param {Document|Element} root
   */
  function initRevealObserver(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var targets = root.querySelectorAll('[data-spand-reveal]:not(.is-revealed)');
    if (!targets.length) return;

    if (isReducedMotion() || !('IntersectionObserver' in window)) {
      revealAll(root);
      return;
    }

    var observer = new IntersectionObserver(
      function (entries, obs) {
        for (var i = 0; i < entries.length; i += 1) {
          var entry = entries[i];
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        }
      },
      {
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.1
      }
    );

    for (var j = 0; j < targets.length; j += 1) {
      observer.observe(targets[j]);
    }

    sectionObservers.set(root, observer);
  }

  /**
   * Bind header mega menu dropdowns and mobile navigation drawer.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initHeaderNavigation(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var dropdowns = root.querySelectorAll('[data-spand-dropdown]');

    for (var i = 0; i < dropdowns.length; i += 1) {
      (function (dropdown) {
        var closeTimer = null;

        dropdown.addEventListener(
          'toggle',
          function () {
            if (!dropdown.open) return;
            for (var k = 0; k < dropdowns.length; k += 1) {
              if (dropdowns[k] !== dropdown) {
                dropdowns[k].open = false;
              }
            }
          },
          listenerOpts
        );

        dropdown.addEventListener(
          'mouseenter',
          function () {
            if (window.innerWidth >= 1024) {
              if (closeTimer) {
                clearTimeout(closeTimer);
                closeTimer = null;
              }
              dropdown.open = true;
            }
          },
          listenerOpts
        );

        dropdown.addEventListener(
          'mouseleave',
          function () {
            if (window.innerWidth >= 1024) {
              closeTimer = setTimeout(function () {
                dropdown.open = false;
              }, 140);
            }
          },
          listenerOpts
        );
      })(dropdowns[i]);
    }

    if (dropdowns.length) {
      document.addEventListener(
        'click',
        function (event) {
          for (var d = 0; d < dropdowns.length; d += 1) {
            if (dropdowns[d].open && !dropdowns[d].contains(event.target)) {
              dropdowns[d].open = false;
            }
          }
        },
        listenerOpts
      );

      document.addEventListener(
        'keydown',
        function (event) {
          if (event.key !== 'Escape') return;
          for (var d = 0; d < dropdowns.length; d += 1) {
            dropdowns[d].open = false;
          }
        },
        listenerOpts
      );
    }

    var closeDrawerAnimated = function (drawer) {
      if (!drawer || !drawer.open) return;
      if (reducedMotionQuery && reducedMotionQuery.matches) {
        drawer.close();
        return;
      }
      if (drawer.classList.contains('is-closing')) return;
      drawer.classList.add('is-closing');

      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        drawer.classList.remove('is-closing');
        if (drawer.open) {
          drawer.close();
        }
      };

      drawer.addEventListener(
        'animationend',
        function onEnd(event) {
          if (event.target === drawer) {
            drawer.removeEventListener('animationend', onEnd);
            finish();
          }
        },
        listenerOpts
      );
      window.setTimeout(finish, 260);
    };

    var drawerTriggers = root.querySelectorAll('[data-spand-drawer-open]');
    for (var t = 0; t < drawerTriggers.length; t += 1) {
      drawerTriggers[t].addEventListener(
        'click',
        function (event) {
          var drawerId = event.currentTarget.getAttribute('data-spand-drawer-open');
          var drawer = drawerId ? document.getElementById(drawerId) : null;
          if (drawer && typeof drawer.showModal === 'function') {
            drawer.classList.remove('is-closing');
            drawer.showModal();
          }
        },
        listenerOpts
      );
    }

    var drawers = root.querySelectorAll('.spand-drawer');
    for (var m = 0; m < drawers.length; m += 1) {
      (function (drawer) {
        var closeBtn = drawer.querySelector('[data-spand-drawer-close]');
        if (closeBtn) {
          closeBtn.addEventListener(
            'click',
            function () {
              closeDrawerAnimated(drawer);
            },
            listenerOpts
          );
        }

        drawer.addEventListener(
          'click',
          function (event) {
            if (event.target === drawer) {
              closeDrawerAnimated(drawer);
            }
          },
          listenerOpts
        );

        drawer.addEventListener(
          'cancel',
          function (event) {
            event.preventDefault();
            closeDrawerAnimated(drawer);
          },
          listenerOpts
        );
      })(drawers[m]);
    }
  }

  /**
   * Bind Quick View modal dialogs inside a section or document root.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initQuickView(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var triggers = root.querySelectorAll('[data-spand-quick-view-trigger]');

    for (var i = 0; i < triggers.length; i += 1) {
      triggers[i].addEventListener(
        'click',
        function (event) {
          var dialogId = event.currentTarget.getAttribute('data-spand-quick-view-trigger');
          var dialog = dialogId ? document.getElementById(dialogId) : null;
          if (dialog && typeof dialog.showModal === 'function') {
            dialog.showModal();
          }
        },
        listenerOpts
      );
    }

    var dialogs = root.querySelectorAll('.spand-quick-view-dialog, .spand-modal');
    for (var j = 0; j < dialogs.length; j += 1) {
      (function (dialog) {
        var closeBtn = dialog.querySelector('[data-spand-quick-view-close], [data-spand-modal-close]');
        if (closeBtn) {
          closeBtn.addEventListener(
            'click',
            function () {
              dialog.close();
            },
            listenerOpts
          );
        }

        dialog.addEventListener(
          'click',
          function (event) {
            if (event.target === dialog) {
              dialog.close();
            }
          },
          listenerOpts
        );
      })(dialogs[j]);
    }

    var modalTriggers = root.querySelectorAll('[data-spand-modal-open]');
    for (var k = 0; k < modalTriggers.length; k += 1) {
      modalTriggers[k].addEventListener(
        'click',
        function (event) {
          var modalId = event.currentTarget.getAttribute('data-spand-modal-open');
          var modal = modalId ? document.getElementById(modalId) : null;
          if (modal && typeof modal.showModal === 'function') {
            modal.showModal();
          }
        },
        listenerOpts
      );
    }

    var activeZoomList = [];
    var activeZoomIdx = 0;
    var activeModalStates = new WeakMap();
    var passiveFalseOpts = signal ? { signal: signal, passive: false } : { passive: false };

    var getModalState = function (zModal) {
      var st = activeModalStates.get(zModal);
      if (!st) {
        st = { scale: 1, tx: 0, ty: 0 };
        activeModalStates.set(zModal, st);
      }
      return st;
    };

    var clampPan = function (zStage, zImg, s, x, y, elastic) {
      if (s <= 1.01) return { x: 0, y: 0 };
      var stageW = zStage.clientWidth || 0;
      var stageH = zStage.clientHeight || 0;
      var baseW = zImg ? zImg.offsetWidth : stageW;
      var baseH = zImg ? zImg.offsetHeight : stageH;
      var maxX = Math.max(0, (baseW * s - stageW) * 0.5);
      var maxY = Math.max(0, (baseH * s - stageH) * 0.5);
      var pad = elastic ? 28 : 0;
      return {
        x: Math.max(-maxX - pad, Math.min(maxX + pad, x)),
        y: Math.max(-maxY - pad, Math.min(maxY + pad, y))
      };
    };

    var applyModalZoom = function (zModal, s, x, y, immediate, elastic) {
      var zStage = zModal.querySelector('[data-spand-zoom-stage]');
      var zImg = zStage ? zStage.querySelector('.spand-zoom-modal__img') : null;
      if (!zStage) return;

      var st = getModalState(zModal);
      var minS = elastic ? 0.9 : 1;
      var maxS = elastic ? 3.5 : 3.2;
      var clampedS = Math.max(minS, Math.min(maxS, s));
      var clamped = clampPan(zStage, zImg, clampedS, x, y, elastic);

      st.scale = clampedS;
      st.tx = clamped.x;
      st.ty = clamped.y;

      zStage.classList.toggle('is-interacting', !!immediate);
      zStage.classList.toggle('is-zoomed', clampedS > 1.05);
      zStage.style.setProperty('--spand-mzs', clampedS.toFixed(3));
      zStage.style.setProperty('--spand-mzx', clamped.x.toFixed(1) + 'px');
      zStage.style.setProperty('--spand-mzy', clamped.y.toFixed(1) + 'px');

      var scaleBtn = zModal.querySelector('[data-spand-zoom-reset]');
      if (scaleBtn) {
        var displayS = Math.max(1, clampedS);
        scaleBtn.textContent = (Math.abs(displayS - Math.round(displayS)) < 0.08 ? Math.round(displayS) : displayS.toFixed(1)) + '×';
      }
      var outBtn = zModal.querySelector('[data-spand-zoom-out]');
      var inBtn = zModal.querySelector('[data-spand-zoom-in]');
      if (outBtn) outBtn.disabled = clampedS <= 1.02;
      if (inBtn) inBtn.disabled = clampedS >= 3.15;
    };

    var zoomModalAroundPoint = function (zModal, nextScale, clientX, clientY, immediate, elastic) {
      var zStage = zModal.querySelector('[data-spand-zoom-stage]');
      if (!zStage) return;
      var st = getModalState(zModal);
      var rect = zStage.getBoundingClientRect();
      var cx = clientX - (rect.left + rect.width * 0.5);
      var cy = clientY - (rect.top + rect.height * 0.5);
      var ratio = st.scale > 0 ? nextScale / st.scale : 1;
      var nx = cx - (cx - st.tx) * ratio;
      var ny = cy - (cy - st.ty) * ratio;
      applyModalZoom(zModal, nextScale, nx, ny, immediate, elastic);
    };

    var showZoomAt = function (zModal, index) {
      if (!activeZoomList.length) return;
      activeZoomIdx = (index + activeZoomList.length) % activeZoomList.length;
      var item = activeZoomList[activeZoomIdx];
      var zoomStage = zModal.querySelector('[data-spand-zoom-stage]');
      if (!zoomStage || !item || !item.src) return;

      var zoomImg = zoomStage.querySelector('.spand-zoom-modal__img');
      if (!zoomImg) {
        zoomImg = document.createElement('img');
        zoomImg.className = 'spand-zoom-modal__img';
        zoomImg.width = 2400;
        zoomImg.height = 3000;
        zoomImg.draggable = false;
        zoomStage.appendChild(zoomImg);
      }
      applyModalZoom(zModal, 1, 0, 0, true, false);
      zoomImg.style.opacity = '0.65';
      zoomImg.onload = function () {
        zoomImg.style.opacity = '1';
      };
      zoomImg.src = item.src;
      zoomImg.alt = item.alt || '';
      if (zoomImg.complete) {
        zoomImg.style.opacity = '1';
      }

      var counterEl = zModal.querySelector('[data-spand-zoom-counter]');
      if (counterEl) {
        counterEl.textContent = (activeZoomIdx + 1) + ' / ' + activeZoomList.length;
      }
      var capEl = zModal.querySelector('[data-spand-zoom-caption]');
      if (capEl) {
        capEl.textContent = item.alt || '';
      }
      var thumbBtns = zModal.querySelectorAll('.spand-zoom-modal__thumb-btn');
      for (var tb = 0; tb < thumbBtns.length; tb += 1) {
        thumbBtns[tb].classList.toggle('is-active', tb === activeZoomIdx);
      }
    };

    var buildZoomThumbs = function (zModal) {
      var wrap = zModal.querySelector('[data-spand-zoom-thumbs]');
      if (!wrap) return;
      wrap.innerHTML = '';
      for (var zi = 0; zi < activeZoomList.length; zi += 1) {
        (function (idx, item) {
          var tBtn = document.createElement('button');
          tBtn.type = 'button';
          tBtn.className = 'spand-zoom-modal__thumb-btn' + (idx === activeZoomIdx ? ' is-active' : '');
          tBtn.setAttribute('aria-label', 'View image ' + (idx + 1));
          var tImg = document.createElement('img');
          tImg.src = item.thumb || item.src;
          tImg.alt = '';
          tBtn.appendChild(tImg);
          tBtn.addEventListener('click', function () {
            showZoomAt(zModal, idx);
          });
          wrap.appendChild(tBtn);
        })(zi, activeZoomList[zi]);
      }
    };

    var openZoomFromTrigger = function (btn) {
      var zoomModalId = btn.getAttribute('data-spand-zoom-trigger');
      var zoomModal = zoomModalId ? document.getElementById(zoomModalId) : null;
      if (!zoomModal || typeof zoomModal.showModal !== 'function') return;

      var allSameTriggers = document.querySelectorAll('[data-spand-zoom-trigger="' + zoomModalId + '"]');
      activeZoomList = [];
      activeZoomIdx = 0;
      for (var zt = 0; zt < allSameTriggers.length; zt += 1) {
        var slideWrap = allSameTriggers[zt].closest('.spand-product__media-slide');
        var colorFilteredOut = slideWrap && slideWrap.getAttribute('data-spand-color-hidden') === 'true';
        if (!colorFilteredOut || allSameTriggers[zt] === btn) {
          if (allSameTriggers[zt] === btn) {
            activeZoomIdx = activeZoomList.length;
          }
          activeZoomList.push({
            src: allSameTriggers[zt].getAttribute('data-zoom-src'),
            thumb: allSameTriggers[zt].getAttribute('data-zoom-thumb') || '',
            alt: allSameTriggers[zt].getAttribute('data-zoom-alt') || ''
          });
        }
      }

      var hasMultiZoom = activeZoomList.length > 1;
      var zPrevBtn = zoomModal.querySelector('[data-spand-zoom-prev]');
      var zNextBtn = zoomModal.querySelector('[data-spand-zoom-next]');
      var zThumbsWrap = zoomModal.querySelector('[data-spand-zoom-thumbs]');
      if (zPrevBtn) zPrevBtn.hidden = !hasMultiZoom;
      if (zNextBtn) zNextBtn.hidden = !hasMultiZoom;
      if (zThumbsWrap) zThumbsWrap.hidden = !hasMultiZoom;

      var prodSec = btn.closest('[data-spand-product-section]');
      var stickyVar = prodSec ? prodSec.querySelector('[data-spand-sticky-variant]') : null;
      var varEl = zoomModal.querySelector('[data-spand-zoom-variant]');
      if (varEl && stickyVar) {
        var cleanVar = stickyVar.textContent.split('·')[0].trim();
        if (cleanVar && cleanVar !== 'Default Title') {
          varEl.textContent = cleanVar;
          varEl.hidden = false;
        }
      }

      buildZoomThumbs(zoomModal);
      showZoomAt(zoomModal, activeZoomIdx);
      zoomModal.showModal();
    };

    var zoomTriggers = root.querySelectorAll('[data-spand-zoom-trigger]');
    for (var z = 0; z < zoomTriggers.length; z += 1) {
      zoomTriggers[z].addEventListener(
        'click',
        function (event) {
          event.stopPropagation();
          openZoomFromTrigger(event.currentTarget);
        },
        listenerOpts
      );
    }

    var inlineSlides = root.querySelectorAll('.spand-product__media-slide');
    for (var is = 0; is < inlineSlides.length; is += 1) {
      (function (slideEl) {
        var hasInlineZoom = slideEl.hasAttribute('data-spand-inline-zoom');
        var justPinchedUntil = 0;

        if (hasInlineZoom) {
          var hoverRaf = 0;
          var isHovering = false;
          var curX = 0;
          var curY = 0;
          var targetX = 0;
          var targetY = 0;
          var hoverScale = 1.85;

          var tickHoverZoom = function () {
            curX += (targetX - curX) * 0.24;
            curY += (targetY - curY) * 0.24;
            slideEl.style.setProperty('--spand-inline-tx', curX.toFixed(2) + 'px');
            slideEl.style.setProperty('--spand-inline-ty', curY.toFixed(2) + 'px');
            if (isHovering && (Math.abs(targetX - curX) > 0.2 || Math.abs(targetY - curY) > 0.2)) {
              hoverRaf = window.requestAnimationFrame(tickHoverZoom);
            } else {
              hoverRaf = 0;
            }
          };

          slideEl.addEventListener(
            'mouseenter',
            function (event) {
              if (event.pointerType === 'touch') return;
              isHovering = true;
              slideEl.classList.remove('is-pinch-settling');
              slideEl.classList.add('is-hover-zoom');
              slideEl.style.setProperty('--spand-inline-scale', String(hoverScale));
            },
            listenerOpts
          );

          slideEl.addEventListener(
            'mousemove',
            function (event) {
              if (!isHovering) return;
              var rect = slideEl.getBoundingClientRect();
              if (!rect.width || !rect.height) return;
              var nx = (event.clientX - rect.left) / rect.width - 0.5;
              var ny = (event.clientY - rect.top) / rect.height - 0.5;
              targetX = -nx * rect.width * (hoverScale - 1);
              targetY = -ny * rect.height * (hoverScale - 1);
              if (!hoverRaf) {
                hoverRaf = window.requestAnimationFrame(tickHoverZoom);
              }
            },
            listenerOpts
          );

          slideEl.addEventListener(
            'mouseleave',
            function () {
              isHovering = false;
              if (hoverRaf) {
                window.cancelAnimationFrame(hoverRaf);
                hoverRaf = 0;
              }
              curX = 0;
              curY = 0;
              targetX = 0;
              targetY = 0;
              slideEl.classList.remove('is-hover-zoom');
              slideEl.style.setProperty('--spand-inline-scale', '1');
              slideEl.style.setProperty('--spand-inline-tx', '0px');
              slideEl.style.setProperty('--spand-inline-ty', '0px');
            },
            listenerOpts
          );

          var pinchActive = false;
          var pinchStartDist = 0;
          var pinchStartMid = { x: 0, y: 0 };
          var pinchRect = null;
          var pinchSettleTimer = 0;
          var pinchBadge = null;

          var showPinchBadge = function (scaleVal) {
            if (!pinchBadge) {
              pinchBadge = document.createElement('span');
              pinchBadge.className = 'spand-product__pinch-badge';
              slideEl.appendChild(pinchBadge);
            }
            pinchBadge.textContent = scaleVal.toFixed(1) + '×';
            pinchBadge.classList.add('is-visible');
          };

          var hidePinchBadge = function () {
            if (pinchBadge) {
              pinchBadge.classList.remove('is-visible');
            }
          };

          slideEl.addEventListener(
            'touchstart',
            function (event) {
              if (event.touches.length === 2) {
                if (pinchSettleTimer) {
                  window.clearTimeout(pinchSettleTimer);
                  pinchSettleTimer = 0;
                }
                var t1 = event.touches[0];
                var t2 = event.touches[1];
                pinchStartDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY) || 1;
                pinchRect = slideEl.getBoundingClientRect();
                pinchStartMid = {
                  x: (t1.clientX + t2.clientX) * 0.5,
                  y: (t1.clientY + t2.clientY) * 0.5
                };
                pinchActive = true;
                slideEl.classList.remove('is-pinch-settling');
                slideEl.classList.add('is-pinching');
                slideEl.style.zIndex = '6';
              }
            },
            listenerOpts
          );

          slideEl.addEventListener(
            'touchmove',
            function (event) {
              if (!pinchActive || event.touches.length !== 2 || !pinchRect) return;
              event.preventDefault();
              var t1 = event.touches[0];
              var t2 = event.touches[1];
              var curDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY) || pinchStartDist;
              var rawScale = curDist / pinchStartDist;
              var softScale = rawScale > 2.6 ? 2.6 + (rawScale - 2.6) * 0.35 : rawScale;
              softScale = Math.max(0.94, Math.min(3.15, softScale));

              var midX = (t1.clientX + t2.clientX) * 0.5;
              var midY = (t1.clientY + t2.clientY) * 0.5;
              var relX = pinchStartMid.x - (pinchRect.left + pinchRect.width * 0.5);
              var relY = pinchStartMid.y - (pinchRect.top + pinchRect.height * 0.5);
              var panX = (midX - pinchStartMid.x) - relX * (softScale - 1) * 0.65;
              var panY = (midY - pinchStartMid.y) - relY * (softScale - 1) * 0.65;
              var maxPanX = Math.max(40, pinchRect.width * (softScale - 1) * 0.55);
              var maxPanY = Math.max(40, pinchRect.height * (softScale - 1) * 0.55);
              panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
              panY = Math.max(-maxPanY, Math.min(maxPanY, panY));

              slideEl.style.setProperty('--spand-inline-scale', softScale.toFixed(3));
              slideEl.style.setProperty('--spand-inline-tx', panX.toFixed(1) + 'px');
              slideEl.style.setProperty('--spand-inline-ty', panY.toFixed(1) + 'px');
              if (softScale > 1.05) {
                showPinchBadge(softScale);
              }
            },
            passiveFalseOpts
          );

          var settleInlinePinch = function () {
            if (!pinchActive) return;
            pinchActive = false;
            justPinchedUntil = Date.now() + 340;
            slideEl.classList.remove('is-pinching');
            slideEl.classList.add('is-pinch-settling');
            slideEl.style.setProperty('--spand-inline-scale', '1');
            slideEl.style.setProperty('--spand-inline-tx', '0px');
            slideEl.style.setProperty('--spand-inline-ty', '0px');
            hidePinchBadge();
            pinchSettleTimer = window.setTimeout(function () {
              slideEl.classList.remove('is-pinch-settling');
              slideEl.style.zIndex = '';
            }, 380);
          };

          slideEl.addEventListener(
            'touchend',
            function (event) {
              if (pinchActive && event.touches.length < 2) {
                settleInlinePinch();
              }
            },
            listenerOpts
          );
          slideEl.addEventListener('touchcancel', settleInlinePinch, listenerOpts);
        }

        var slideTrigger = slideEl.querySelector('[data-spand-zoom-trigger]');
        if (slideTrigger) {
          slideEl.addEventListener(
            'click',
            function (event) {
              if (Date.now() < justPinchedUntil) return;
              if (event.target.closest('button, a, video, iframe')) return;
              openZoomFromTrigger(slideTrigger);
            },
            listenerOpts
          );
        }
      })(inlineSlides[is]);
    }

    var zoomModals = root.querySelectorAll('.spand-zoom-modal');
    for (var zm = 0; zm < zoomModals.length; zm += 1) {
      (function (zModal) {
        var zClose = zModal.querySelector('[data-spand-modal-close]');
        var zPrev = zModal.querySelector('[data-spand-zoom-prev]');
        var zNext = zModal.querySelector('[data-spand-zoom-next]');
        var zIn = zModal.querySelector('[data-spand-zoom-in]');
        var zOut = zModal.querySelector('[data-spand-zoom-out]');
        var zReset = zModal.querySelector('[data-spand-zoom-reset]');
        var zStage = zModal.querySelector('[data-spand-zoom-stage]');

        if (zStage) {
          var dragDown = false;
          var dragMoved = false;
          var dragStartX = 0;
          var dragStartY = 0;
          var dragStartTx = 0;
          var dragStartTy = 0;

          zStage.addEventListener(
            'mousedown',
            function (event) {
              if (event.button !== 0) return;
              var st = getModalState(zModal);
              dragDown = true;
              dragMoved = false;
              dragStartX = event.clientX;
              dragStartY = event.clientY;
              dragStartTx = st.tx;
              dragStartTy = st.ty;
              if (st.scale > 1.05) {
                zStage.classList.add('is-dragging');
              }
            },
            listenerOpts
          );

          window.addEventListener(
            'mousemove',
            function (event) {
              if (!dragDown) return;
              var dx = event.clientX - dragStartX;
              var dy = event.clientY - dragStartY;
              if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
                dragMoved = true;
              }
              var st = getModalState(zModal);
              if (dragMoved && st.scale > 1.05) {
                applyModalZoom(zModal, st.scale, dragStartTx + dx, dragStartTy + dy, true, false);
              }
            },
            listenerOpts
          );

          window.addEventListener(
            'mouseup',
            function (event) {
              if (!dragDown) return;
              dragDown = false;
              zStage.classList.remove('is-dragging');
              if (!dragMoved && zStage.contains(event.target)) {
                var st = getModalState(zModal);
                if (st.scale > 1.05) {
                  applyModalZoom(zModal, 1, 0, 0, false, false);
                } else {
                  zoomModalAroundPoint(zModal, 2.2, event.clientX, event.clientY, false, false);
                }
              }
            },
            listenerOpts
          );

          zStage.addEventListener(
            'wheel',
            function (event) {
              if (!zModal.open) return;
              event.preventDefault();
              var st = getModalState(zModal);
              var delta = -event.deltaY * 0.0028;
              var nextS = Math.max(1, Math.min(3.2, st.scale + delta));
              if (nextS <= 1.04) {
                applyModalZoom(zModal, 1, 0, 0, true, false);
              } else {
                zoomModalAroundPoint(zModal, nextS, event.clientX, event.clientY, true, false);
              }
            },
            passiveFalseOpts
          );

          var mPinch = false;
          var mPinchDist0 = 1;
          var mPinchScale0 = 1;
          var mPinchTx0 = 0;
          var mPinchTy0 = 0;
          var mPinchMid0 = { x: 0, y: 0 };
          var mTouchMode = 'none';
          var mTouchX0 = 0;
          var mTouchY0 = 0;
          var mTouchTx0 = 0;
          var mTouchTy0 = 0;
          var mTouchMoved = false;
          var mLastTap = 0;

          zStage.addEventListener(
            'touchstart',
            function (event) {
              var st = getModalState(zModal);
              if (event.touches.length === 2) {
                var t1 = event.touches[0];
                var t2 = event.touches[1];
                mPinch = true;
                mTouchMode = 'pinch';
                mPinchDist0 = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY) || 1;
                mPinchScale0 = st.scale;
                mPinchTx0 = st.tx;
                mPinchTy0 = st.ty;
                mPinchMid0 = {
                  x: (t1.clientX + t2.clientX) * 0.5,
                  y: (t1.clientY + t2.clientY) * 0.5
                };
              } else if (event.touches.length === 1 && !mPinch) {
                var t = event.touches[0];
                mTouchMode = st.scale > 1.05 ? 'pan' : 'swipe';
                mTouchX0 = t.clientX;
                mTouchY0 = t.clientY;
                mTouchTx0 = st.tx;
                mTouchTy0 = st.ty;
                mTouchMoved = false;
              }
            },
            listenerOpts
          );

          zStage.addEventListener(
            'touchmove',
            function (event) {
              event.preventDefault();
              if (mPinch && event.touches.length === 2) {
                var t1 = event.touches[0];
                var t2 = event.touches[1];
                var d = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY) || mPinchDist0;
                var nextS = mPinchScale0 * (d / mPinchDist0);
                var midX = (t1.clientX + t2.clientX) * 0.5;
                var midY = (t1.clientY + t2.clientY) * 0.5;
                var rect = zStage.getBoundingClientRect();
                var cx = mPinchMid0.x - (rect.left + rect.width * 0.5);
                var cy = mPinchMid0.y - (rect.top + rect.height * 0.5);
                var ratio = nextS / (mPinchScale0 || 1);
                var nx = (midX - mPinchMid0.x) + cx - (cx - mPinchTx0) * ratio;
                var ny = (midY - mPinchMid0.y) + cy - (cy - mPinchTy0) * ratio;
                applyModalZoom(zModal, nextS, nx, ny, true, true);
              } else if (!mPinch && event.touches.length === 1 && mTouchMode === 'pan') {
                var t = event.touches[0];
                var dx = t.clientX - mTouchX0;
                var dy = t.clientY - mTouchY0;
                if (Math.abs(dx) > 4 || Math.abs(dy) > 4) mTouchMoved = true;
                var st = getModalState(zModal);
                applyModalZoom(zModal, st.scale, mTouchTx0 + dx, mTouchTy0 + dy, true, false);
              } else if (!mPinch && event.touches.length === 1 && mTouchMode === 'swipe') {
                var ts = event.touches[0];
                if (Math.abs(ts.clientX - mTouchX0) > 8 || Math.abs(ts.clientY - mTouchY0) > 8) {
                  mTouchMoved = true;
                }
              }
            },
            passiveFalseOpts
          );

          zStage.addEventListener(
            'touchend',
            function (event) {
              var st = getModalState(zModal);
              if (mPinch && event.touches.length < 2) {
                mPinch = false;
                mTouchMode = 'none';
                if (st.scale < 1.14) {
                  applyModalZoom(zModal, 1, 0, 0, false, false);
                } else {
                  var settledS = Math.min(3.2, st.scale);
                  applyModalZoom(zModal, settledS, st.tx, st.ty, false, false);
                }
                return;
              }
              if (!mPinch && event.touches.length === 0) {
                if (mTouchMode === 'swipe' && mTouchMoved && event.changedTouches[0]) {
                  var swipeDx = event.changedTouches[0].clientX - mTouchX0;
                  if (Math.abs(swipeDx) > 48) {
                    showZoomAt(zModal, swipeDx < 0 ? activeZoomIdx + 1 : activeZoomIdx - 1);
                    mTouchMode = 'none';
                    return;
                  }
                }
                if (!mTouchMoved && event.changedTouches[0]) {
                  var now = Date.now();
                  if (now - mLastTap < 280) {
                    mLastTap = 0;
                    if (st.scale > 1.08) {
                      applyModalZoom(zModal, 1, 0, 0, false, false);
                    } else {
                      zoomModalAroundPoint(zModal, 2.2, event.changedTouches[0].clientX, event.changedTouches[0].clientY, false, false);
                    }
                  } else {
                    mLastTap = now;
                  }
                }
                mTouchMode = 'none';
              }
            },
            listenerOpts
          );
        }

        if (zIn) {
          zIn.addEventListener(
            'click',
            function () {
              var st = getModalState(zModal);
              var next = st.scale < 1.6 ? 2 : 3;
              applyModalZoom(zModal, next, st.tx, st.ty, false, false);
            },
            listenerOpts
          );
        }
        if (zOut) {
          zOut.addEventListener(
            'click',
            function () {
              var st = getModalState(zModal);
              if (st.scale <= 2.15) {
                applyModalZoom(zModal, 1, 0, 0, false, false);
              } else {
                applyModalZoom(zModal, 2, st.tx, st.ty, false, false);
              }
            },
            listenerOpts
          );
        }
        if (zReset) {
          zReset.addEventListener(
            'click',
            function () {
              var st = getModalState(zModal);
              if (st.scale > 1.05) {
                applyModalZoom(zModal, 1, 0, 0, false, false);
              } else {
                applyModalZoom(zModal, 2, 0, 0, false, false);
              }
            },
            listenerOpts
          );
        }
        if (zClose) {
          zClose.addEventListener(
            'click',
            function () {
              zModal.close();
            },
            listenerOpts
          );
        }
        if (zPrev) {
          zPrev.addEventListener(
            'click',
            function () {
              showZoomAt(zModal, activeZoomIdx - 1);
            },
            listenerOpts
          );
        }
        if (zNext) {
          zNext.addEventListener(
            'click',
            function () {
              showZoomAt(zModal, activeZoomIdx + 1);
            },
            listenerOpts
          );
        }
        zModal.addEventListener(
          'keydown',
          function (event) {
            if (event.key === 'ArrowLeft') showZoomAt(zModal, activeZoomIdx - 1);
            if (event.key === 'ArrowRight') showZoomAt(zModal, activeZoomIdx + 1);
          },
          listenerOpts
        );
        zModal.addEventListener(
          'click',
          function (event) {
            if (event.target === zModal) {
              zModal.close();
            }
          },
          listenerOpts
        );
      })(zoomModals[zm]);
    }
  }

  /**
   * Handle clickable color swatches and hover/autoplay videos on product cards.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initProductCards(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var cards = root.querySelectorAll('[data-spand-product-card]');

    for (var i = 0; i < cards.length; i += 1) {
      (function (card) {
        var hoverVideo = card.querySelector('.spand-product-card__secondary .spand-product-card__video');
        if (hoverVideo && !isReducedMotion()) {
          var startVideo = function () {
            if (typeof hoverVideo.play === 'function') {
              var p = hoverVideo.play();
              if (p && typeof p.catch === 'function') p.catch(function () {});
            }
          };
          var stopVideo = function () {
            if (typeof hoverVideo.pause === 'function') hoverVideo.pause();
          };
          card.addEventListener('mouseenter', startVideo, listenerOpts);
          card.addEventListener('mouseleave', stopVideo, listenerOpts);
          card.addEventListener('focusin', startVideo, listenerOpts);
          card.addEventListener('focusout', stopVideo, listenerOpts);
        }

        var swatches = card.querySelectorAll('[data-spand-card-swatch]');
        var primaryImg = card.querySelector('.spand-product-card__primary-img');
        var secondaryWrap = card.querySelector('.spand-product-card__secondary');
        var secondaryImg = card.querySelector('.spand-product-card__secondary-img');
        var cardLinks = card.querySelectorAll('[data-spand-card-link], .spand-product-card__media > a.spand-image');
        var colorLabelEl = card.querySelector('[data-spand-card-color-label]');
        var quickAddForm = card.querySelector('.spand-product-card__quick-add-form');
        var variantInput = card.querySelector('[data-spand-card-variant-input]');
        var variantsEl = card.querySelector('[data-spand-card-variants]');
        var mediaJsonEl = card.querySelector('[data-spand-card-media]');
        var cardVariants = [];
        var allCardMedia = [];
        var activeCardMedia = [];
        var cardMediaIdx = 0;
        var colorPos = variantsEl ? variantsEl.getAttribute('data-color-option-pos') : '';
        var sizePos = variantsEl ? variantsEl.getAttribute('data-size-option-pos') : '';
        if (variantsEl) {
          try {
            cardVariants = JSON.parse(variantsEl.textContent || '[]');
          } catch (e) {
            cardVariants = [];
          }
        }
        if (mediaJsonEl) {
          try {
            allCardMedia = JSON.parse(mediaJsonEl.textContent || '[]');
          } catch (e2) {
            allCardMedia = [];
          }
        }
        activeCardMedia = allCardMedia.slice();

        var mediaWrap = card.querySelector('.spand-product-card__media');
        var swapToken = 0;
        var hasStepped = false;

        var preloadAdjacent = function (list, idx) {
          if (!list || list.length < 2) return;
          var nextIdx = (idx + 1) % list.length;
          var prevIdx = (idx - 1 + list.length) % list.length;
          if (list[nextIdx] && list[nextIdx].src) {
            var imgNext = new Image();
            imgNext.src = list[nextIdx].src;
          }
          if (list[prevIdx] && list[prevIdx].src) {
            var imgPrev = new Image();
            imgPrev.src = list[prevIdx].src;
          }
        };

        var getVisibleCardSrc = function () {
          if (
            secondaryImg &&
            secondaryWrap &&
            !card.classList.contains('is-carousel-active') &&
            parseFloat(window.getComputedStyle(secondaryWrap).opacity || '0') > 0.35
          ) {
            return secondaryImg.currentSrc || secondaryImg.src;
          }
          return primaryImg ? primaryImg.currentSrc || primaryImg.src : '';
        };

        var smoothSwapPrimary = function (nextSrc, nextAlt, delta, visualCurrentSrc) {
          if (!primaryImg || !nextSrc) return;
          var currentSrc = visualCurrentSrc || getVisibleCardSrc();
          if (currentSrc === nextSrc) return;

          if (!mediaWrap || (reducedMotionQuery && reducedMotionQuery.matches)) {
            card.classList.add('is-carousel-active');
            primaryImg.removeAttribute('srcset');
            primaryImg.src = nextSrc;
            if (nextAlt) primaryImg.alt = nextAlt;
            return;
          }

          swapToken += 1;
          var token = swapToken;

          var oldClones = mediaWrap.querySelectorAll('.spand-product-card__transition-img');
          for (var oc = 0; oc < oldClones.length; oc += 1) {
            if (oldClones[oc].parentNode) oldClones[oc].parentNode.removeChild(oldClones[oc]);
          }

          var ghost = document.createElement('img');
          ghost.src = currentSrc;
          ghost.alt = '';
          ghost.setAttribute('aria-hidden', 'true');
          ghost.className = 'spand-product-card__transition-img';
          mediaWrap.appendChild(ghost);
          void ghost.offsetWidth;

          card.classList.add('is-carousel-active');
          if (secondaryWrap) {
            secondaryWrap.style.opacity = '0';
            secondaryWrap.style.visibility = 'hidden';
          }

          var revealed = false;
          var revealNext = function () {
            if (revealed || token !== swapToken) return;
            revealed = true;
            primaryImg.removeAttribute('srcset');
            primaryImg.src = nextSrc;
            if (nextAlt) primaryImg.alt = nextAlt;

            var startedFade = false;
            var startFadeOut = function () {
              if (startedFade || token !== swapToken) return;
              startedFade = true;
              ghost.classList.add('is-fading');
              window.setTimeout(function () {
                if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
              }, 440);
            };

            if (primaryImg.complete) {
              window.requestAnimationFrame(function () {
                window.requestAnimationFrame(startFadeOut);
              });
            } else {
              primaryImg.addEventListener(
                'load',
                function onLoad() {
                  primaryImg.removeEventListener('load', onLoad);
                  window.requestAnimationFrame(startFadeOut);
                },
                { once: true }
              );
              window.setTimeout(startFadeOut, 320);
            }
          };

          var preloader = new Image();
          preloader.onload = revealNext;
          preloader.onerror = revealNext;
          preloader.src = nextSrc;
          if (preloader.complete) {
            revealNext();
          }
        };

        card.addEventListener(
          'mouseenter',
          function () {
            preloadAdjacent(activeCardMedia.length > 1 ? activeCardMedia : allCardMedia, cardMediaIdx);
          },
          listenerOpts
        );

        var stepCardImage = function (delta) {
          var list = activeCardMedia.length > 1 ? activeCardMedia : allCardMedia;
          if (!list.length || !primaryImg) return;
          var visualSrc = getVisibleCardSrc();
          if (
            !hasStepped &&
            secondaryImg &&
            secondaryWrap &&
            parseFloat(window.getComputedStyle(secondaryWrap).opacity || '0') > 0.35 &&
            list.length > 1
          ) {
            cardMediaIdx = 1;
          }
          hasStepped = true;
          cardMediaIdx = (cardMediaIdx + delta + list.length) % list.length;
          smoothSwapPrimary(list[cardMediaIdx].src, list[cardMediaIdx].alt || '', delta, visualSrc);
          preloadAdjacent(list, cardMediaIdx);
        };

        var prevCardBtn = card.querySelector('[data-spand-card-prev]');
        var nextCardBtn = card.querySelector('[data-spand-card-next]');
        if (prevCardBtn) {
          prevCardBtn.addEventListener(
            'click',
            function (event) {
              event.preventDefault();
              event.stopPropagation();
              stepCardImage(-1);
            },
            listenerOpts
          );
        }
        if (nextCardBtn) {
          nextCardBtn.addEventListener(
            'click',
            function (event) {
              event.preventDefault();
              event.stopPropagation();
              stepCardImage(1);
            },
            listenerOpts
          );
        }

        if (swatches.length) {
          for (var s = 0; s < swatches.length; s += 1) {
            swatches[s].addEventListener(
              'click',
              function (event) {
                var btn = event.currentTarget;
                var newSrc = btn.getAttribute('data-swatch-src');
                var newSecondarySrc = btn.getAttribute('data-swatch-secondary-src');
                var newUrl = btn.getAttribute('data-swatch-url');
                var newVariantId = btn.getAttribute('data-swatch-variant-id');
                var newColorVal = btn.getAttribute('data-swatch-value');

                for (var k = 0; k < swatches.length; k += 1) {
                  swatches[k].classList.toggle('is-active', swatches[k] === btn);
                }

                hasStepped = false;
                card.classList.remove('is-carousel-active');
                if (secondaryWrap) {
                  secondaryWrap.style.display = '';
                  secondaryWrap.style.opacity = '';
                  secondaryWrap.style.visibility = '';
                }

                if (allCardMedia.length && newColorVal) {
                  var cValDown = newColorVal.toLowerCase();
                  var cTok = cValDown.split('/')[0].trim();
                  var filtered = [];
                  for (var am = 0; am < allCardMedia.length; am += 1) {
                    var mAlt = (allCardMedia[am].alt || '').toLowerCase();
                    if (mAlt.indexOf(cValDown) !== -1 || (cTok && mAlt.indexOf(cTok) !== -1)) {
                      filtered.push(allCardMedia[am]);
                    }
                  }
                  activeCardMedia = filtered.length ? filtered : allCardMedia.slice();
                  cardMediaIdx = 0;
                }

                if (primaryImg && newSrc) {
                  smoothSwapPrimary(newSrc, '', 0);
                }

                if (secondaryImg && newSecondarySrc) {
                  secondaryImg.removeAttribute('srcset');
                  secondaryImg.src = newSecondarySrc;
                } else if (secondaryImg && newSrc) {
                  secondaryImg.removeAttribute('srcset');
                  secondaryImg.src = newSrc;
                }

                if (colorLabelEl && newColorVal) {
                  var prefix = colorLabelEl.textContent.indexOf('Colorway:') === 0 ? 'Colorway: ' : '';
                  colorLabelEl.textContent = prefix + newColorVal;
                }

                if (variantInput && newVariantId) {
                  variantInput.value = newVariantId;
                }

                if (newUrl) {
                  for (var l = 0; l < cardLinks.length; l += 1) {
                    cardLinks[l].setAttribute('href', newUrl);
                  }
                }
              },
              listenerOpts
            );
          }
        }

        var askSizeBtn = card.querySelector('[data-spand-ask-size-trigger]');
        var sizeAskBox = card.querySelector('[data-spand-size-ask]');
        var sizeAskClose = card.querySelector('[data-spand-size-ask-close]');
        var pickSizeBtns = card.querySelectorAll('[data-spand-pick-size]');

        if (askSizeBtn && sizeAskBox) {
          askSizeBtn.addEventListener(
            'click',
            function () {
              askSizeBtn.hidden = true;
              sizeAskBox.hidden = false;
            },
            listenerOpts
          );
        }

        if (sizeAskClose && askSizeBtn && sizeAskBox) {
          sizeAskClose.addEventListener(
            'click',
            function () {
              sizeAskBox.hidden = true;
              askSizeBtn.hidden = false;
            },
            listenerOpts
          );
        }

        if (pickSizeBtns.length && cardVariants.length) {
          for (var ps = 0; ps < pickSizeBtns.length; ps += 1) {
            pickSizeBtns[ps].addEventListener(
              'click',
              function (event) {
                var sizeBtn = event.currentTarget;
                var sizeVal = sizeBtn.getAttribute('data-spand-pick-size');
                var activeSwatch = card.querySelector('[data-spand-card-swatch].is-active');
                var activeColorVal = activeSwatch ? activeSwatch.getAttribute('data-swatch-value') : '';
                var cIdx = colorPos !== '' && colorPos !== null ? parseInt(colorPos, 10) : -1;
                var sIdx = sizePos !== '' && sizePos !== null ? parseInt(sizePos, 10) : -1;

                var chosen = null;
                for (var v = 0; v < cardVariants.length; v += 1) {
                  var cv = cardVariants[v];
                  var matchSize = sIdx >= 0 ? cv.options[sIdx] === sizeVal : true;
                  var matchColor = cIdx >= 0 && activeColorVal ? cv.options[cIdx] === activeColorVal : true;
                  if (matchSize && matchColor && cv.available) {
                    chosen = cv;
                    break;
                  }
                }
                if (!chosen) {
                  for (var v2 = 0; v2 < cardVariants.length; v2 += 1) {
                    if (sIdx >= 0 && cardVariants[v2].options[sIdx] === sizeVal && cardVariants[v2].available) {
                      chosen = cardVariants[v2];
                      break;
                    }
                  }
                }
                if (!chosen || !quickAddForm || !variantInput) return;
                variantInput.value = String(chosen.id);
                if (typeof quickAddForm.requestSubmit === 'function') {
                  quickAddForm.requestSubmit();
                } else {
                  quickAddForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
                }
              },
              listenerOpts
            );
          }
        }
      })(cards[i]);
    }

    var autoplayVideos = root.querySelectorAll('.spand-product-card__video--autoplay');
    if (autoplayVideos.length && 'IntersectionObserver' in window && !isReducedMotion()) {
      var vidObserver = new IntersectionObserver(
        function (entries) {
          for (var e = 0; e < entries.length; e += 1) {
            var vid = entries[e].target;
            if (entries[e].isIntersecting) {
              var pr = vid.play();
              if (pr && typeof pr.catch === 'function') pr.catch(function () {});
            } else {
              vid.pause();
            }
          }
        },
        { threshold: 0.2 }
      );
      for (var v = 0; v < autoplayVideos.length; v += 1) {
        vidObserver.observe(autoplayVideos[v]);
      }
    }
  }

  /**
   * Format cents into currency using Shopify money_format string.
   * @param {number} cents
   * @param {string} format
   * @returns {string}
   */
  function formatMoney(cents, format) {
    var numeric = Number(cents || 0) / 100;
    var value = numeric.toFixed(2);
    var template = format || '${{amount}}';
    return template
      .replace(/\{\{\s*amount_no_decimals_with_comma_separator\s*\}\}/g, Math.round(numeric).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'))
      .replace(/\{\{\s*amount_no_decimals\s*\}\}/g, Math.round(numeric).toString())
      .replace(/\{\{\s*amount_with_comma_separator\s*\}\}/g, value.replace('.', ','))
      .replace(/\{\{\s*amount\s*\}\}/g, value);
  }

  /**
   * Bind PDP thumbnail switches when present.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initProductGallery(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var passiveOpts = signal ? { signal: signal, passive: true } : { passive: true };
    var desktopMq = window.matchMedia('(min-width: 48rem)');
    var galleries = root.querySelectorAll('[data-spand-product-gallery]');

    for (var i = 0; i < galleries.length; i += 1) {
      (function (gallery) {
        var thumbs = gallery.querySelectorAll('[data-spand-thumb-target]');
        var slides = gallery.querySelectorAll('[data-spand-media-id]');
        var mainMedia = gallery.querySelector('.spand-product__main-media');
        var stageShell = gallery.querySelector('.spand-product__stage-shell') || mainMedia;
        var counterEl = gallery.querySelector('[data-spand-gallery-counter]');
        if (!slides.length) return;

        var desktopLayout = gallery.getAttribute('data-desktop-layout') || 'mosaic';
        var mobileLayout = gallery.getAttribute('data-mobile-layout') || 'slider';
        var activeMediaId = slides[0].getAttribute('data-spand-media-id') || '';

        var getActiveMode = function () {
          if (desktopMq.matches) return desktopLayout;
          return mobileLayout === 'inherit' ? desktopLayout : mobileLayout;
        };

        var getEligibleSlides = function () {
          var eligible = [];
          for (var s = 0; s < slides.length; s += 1) {
            if (slides[s].getAttribute('data-spand-color-hidden') !== 'true') {
              eligible.push(slides[s]);
            }
          }
          return eligible;
        };

        var syncActiveButtonsAndCounter = function (eligible) {
          var pos = 1;
          for (var e = 0; e < eligible.length; e += 1) {
            if (eligible[e].getAttribute('data-spand-media-id') === activeMediaId) {
              pos = e + 1;
              break;
            }
          }
          for (var b = 0; b < thumbs.length; b += 1) {
            var isMatch = thumbs[b].getAttribute('data-spand-thumb-target') === activeMediaId;
            thumbs[b].setAttribute('aria-current', isMatch ? 'true' : 'false');
          }
          if (counterEl) {
            counterEl.textContent = pos + ' / ' + Math.max(1, eligible.length);
          }
        };

        var syncLayoutAndSlides = function (preferredMediaId) {
          var mode = getActiveMode();
          gallery.setAttribute('data-active-gallery-mode', mode);
          gallery.classList.add('is-gallery-ready');

          var eligible = getEligibleSlides();
          if (preferredMediaId) {
            activeMediaId = preferredMediaId;
          }
          var foundActive = false;
          for (var e = 0; e < eligible.length; e += 1) {
            if (eligible[e].getAttribute('data-spand-media-id') === activeMediaId) {
              foundActive = true;
              break;
            }
          }
          if (!foundActive && eligible.length) {
            activeMediaId = eligible[0].getAttribute('data-spand-media-id') || '';
          }

          var isStage = mode === 'slider' || mode === 'thumbnails' || mode === 'thumbnails_left';
          for (var s = 0; s < slides.length; s += 1) {
            var sid = slides[s].getAttribute('data-spand-media-id');
            var colorOut = slides[s].getAttribute('data-spand-color-hidden') === 'true';
            if (colorOut) {
              slides[s].hidden = true;
            } else if (isStage) {
              slides[s].hidden = sid !== activeMediaId;
            } else {
              slides[s].hidden = false;
            }
          }

          syncActiveButtonsAndCounter(eligible);
          gallery.dispatchEvent(new CustomEvent('spand:gallery-layout-synced', { detail: { mode: mode } }));
        };

        var selectMediaById = function (targetId, shouldScrollPeek) {
          if (!targetId) return;
          activeMediaId = targetId;
          var mode = getActiveMode();
          if (mode === 'peek' && mainMedia && shouldScrollPeek !== false) {
            var eligible = getEligibleSlides();
            for (var e = 0; e < eligible.length; e += 1) {
              if (eligible[e].getAttribute('data-spand-media-id') === targetId) {
                mainMedia.scrollTo({ left: eligible[e].offsetLeft, behavior: 'smooth' });
                break;
              }
            }
            syncActiveButtonsAndCounter(eligible);
          } else {
            syncLayoutAndSlides(targetId);
          }
        };

        for (var t = 0; t < thumbs.length; t += 1) {
          thumbs[t].addEventListener(
            'click',
            function (event) {
              var targetId = event.currentTarget.getAttribute('data-spand-thumb-target');
              selectMediaById(targetId, true);
            },
            listenerOpts
          );
        }

        var stepGallery = function (delta) {
          var eligible = getEligibleSlides();
          if (!eligible.length) return;
          var currentIdx = 0;
          for (var e = 0; e < eligible.length; e += 1) {
            if (eligible[e].getAttribute('data-spand-media-id') === activeMediaId) {
              currentIdx = e;
              break;
            }
          }
          var nextIdx = (currentIdx + delta + eligible.length) % eligible.length;
          var nextId = eligible[nextIdx].getAttribute('data-spand-media-id');
          selectMediaById(nextId, true);
        };

        var gPrev = gallery.querySelector('[data-spand-gallery-prev]');
        var gNext = gallery.querySelector('[data-spand-gallery-next]');
        if (gPrev) {
          gPrev.addEventListener(
            'click',
            function () {
              stepGallery(-1);
            },
            listenerOpts
          );
        }
        if (gNext) {
          gNext.addEventListener(
            'click',
            function () {
              stepGallery(1);
            },
            listenerOpts
          );
        }

        if (stageShell) {
          var swipeX0 = 0;
          var swipeY0 = 0;
          var swipeTracking = false;

          stageShell.addEventListener(
            'touchstart',
            function (event) {
              var mode = getActiveMode();
              var isSingleStage = mode === 'slider' || mode === 'thumbnails' || mode === 'thumbnails_left';
              if (!isSingleStage || event.touches.length !== 1) {
                swipeTracking = false;
                return;
              }
              swipeTracking = true;
              swipeX0 = event.touches[0].clientX;
              swipeY0 = event.touches[0].clientY;
            },
            passiveOpts
          );

          stageShell.addEventListener(
            'touchmove',
            function (event) {
              if (event.touches.length > 1) {
                swipeTracking = false;
              }
            },
            passiveOpts
          );

          stageShell.addEventListener(
            'touchend',
            function (event) {
              if (!swipeTracking || !event.changedTouches[0]) return;
              swipeTracking = false;
              var dx = event.changedTouches[0].clientX - swipeX0;
              var dy = event.changedTouches[0].clientY - swipeY0;
              if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                stepGallery(dx < 0 ? 1 : -1);
              }
            },
            passiveOpts
          );
        }

        if (mainMedia) {
          var peekScrollTimer = 0;
          mainMedia.addEventListener(
            'scroll',
            function () {
              if (getActiveMode() !== 'peek') return;
              if (peekScrollTimer) window.clearTimeout(peekScrollTimer);
              peekScrollTimer = window.setTimeout(function () {
                var eligible = getEligibleSlides();
                if (!eligible.length) return;
                var scrollLeft = mainMedia.scrollLeft;
                var bestSlide = eligible[0];
                var bestDist = Infinity;
                for (var e = 0; e < eligible.length; e += 1) {
                  var d = Math.abs(eligible[e].offsetLeft - scrollLeft);
                  if (d < bestDist) {
                    bestDist = d;
                    bestSlide = eligible[e];
                  }
                }
                activeMediaId = bestSlide.getAttribute('data-spand-media-id') || activeMediaId;
                syncActiveButtonsAndCounter(eligible);
              }, 60);
            },
            passiveOpts
          );
        }

        gallery.addEventListener(
          'spand:gallery-color-filtered',
          function (event) {
            var firstId = event.detail && event.detail.firstMediaId ? event.detail.firstMediaId : '';
            syncLayoutAndSlides(firstId);
            if (getActiveMode() === 'peek' && mainMedia) {
              mainMedia.scrollTo({ left: 0, behavior: 'auto' });
            }
          },
          listenerOpts
        );

        if (typeof desktopMq.addEventListener === 'function') {
          desktopMq.addEventListener('change', function () {
            syncLayoutAndSlides();
          }, listenerOpts);
        } else if (typeof desktopMq.addListener === 'function') {
          desktopMq.addListener(function () {
            syncLayoutAndSlides();
          });
        }

        syncLayoutAndSlides();
      })(galleries[i]);
    }
  }

  /**
   * Initialize PDP color-filtered gallery, variant picker, quantity stepper, and sticky ATC.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initProductSection(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var sections = root.querySelectorAll('[data-spand-product-section]');

    for (var i = 0; i < sections.length; i += 1) {
      (function (sectionEl) {
        var gallery = sectionEl.querySelector('[data-spand-product-gallery]');
        var galleryLayout = sectionEl.getAttribute('data-gallery-layout') || 'grid';
        var slides = sectionEl.querySelectorAll('[data-spand-media-id]');
        var thumbs = sectionEl.querySelectorAll('[data-spand-thumb-target]');

        var syncMosaicLayout = function () {
          var activeMode = gallery ? (gallery.getAttribute('data-active-gallery-mode') || galleryLayout) : galleryLayout;
          for (var clr = 0; clr < slides.length; clr += 1) {
            slides[clr].classList.remove('is-mosaic-lead', 'is-mosaic-tail', 'is-collage-wide');
          }
          if (activeMode !== 'mosaic' && activeMode !== 'collage') return;
          var visibleSlides = [];
          for (var ms = 0; ms < slides.length; ms += 1) {
            if (!slides[ms].hidden) {
              visibleSlides.push(slides[ms]);
            }
          }
          if (activeMode === 'mosaic') {
            if (visibleSlides.length === 1 || visibleSlides.length >= 3) {
              visibleSlides[0].classList.add('is-mosaic-lead');
            }
            if (visibleSlides.length >= 4 && visibleSlides.length % 2 === 0) {
              visibleSlides[visibleSlides.length - 1].classList.add('is-mosaic-tail');
            }
          } else if (activeMode === 'collage') {
            for (var cs = 0; cs < visibleSlides.length; cs += 1) {
              if ((cs + 1) % 3 === 0) {
                visibleSlides[cs].classList.add('is-collage-wide');
              }
            }
          }
        };

        if (gallery) {
          gallery.addEventListener('spand:gallery-layout-synced', syncMosaicLayout, listenerOpts);
        }

        var pdpVideos = sectionEl.querySelectorAll('[data-spand-pdp-video] video');
        if (pdpVideos.length && !(reducedMotionQuery && reducedMotionQuery.matches) && typeof IntersectionObserver === 'function') {
          var vObs = new IntersectionObserver(
            function (entries) {
              for (var ve = 0; ve < entries.length; ve += 1) {
                var vid = entries[ve].target;
                if (entries[ve].isIntersecting && !vid.closest('[hidden]')) {
                  var p = vid.play();
                  if (p && typeof p.catch === 'function') p.catch(function () {});
                } else {
                  vid.pause();
                }
              }
            },
            { threshold: 0.35 }
          );
          for (var pv = 0; pv < pdpVideos.length; pv += 1) {
            vObs.observe(pdpVideos[pv]);
          }
        }

        /**
         * Filter PDP media slides and thumbnails so only images matching the selected color appear.
         * @param {string} colorHandle
         */
        var filterGalleryByColor = function (colorHandle) {
          if (!colorHandle || !slides.length) return;

          var matchedSlides = [];
          for (var s = 0; s < slides.length; s += 1) {
            if (slides[s].getAttribute('data-spand-media-color') === colorHandle) {
              matchedSlides.push(slides[s]);
            }
          }

          if (!matchedSlides.length) return;

          for (var a = 0; a < slides.length; a += 1) {
            var belongs = slides[a].getAttribute('data-spand-media-color') === colorHandle;
            slides[a].setAttribute('data-spand-color-hidden', belongs ? 'false' : 'true');
          }

          for (var t = 0; t < thumbs.length; t += 1) {
            var thumbBelongs = thumbs[t].getAttribute('data-spand-media-color') === colorHandle;
            thumbs[t].hidden = !thumbBelongs;
          }

          var firstMediaId = matchedSlides[0].getAttribute('data-spand-media-id') || '';
          if (gallery) {
            gallery.dispatchEvent(
              new CustomEvent('spand:gallery-color-filtered', {
                detail: { firstMediaId: firstMediaId }
              })
            );
          }
        };

        syncMosaicLayout();

        var qtyWrap = sectionEl.querySelector('[data-spand-qty-wrap]');
        if (qtyWrap) {
          var qtyInput = qtyWrap.querySelector('input[name="quantity"]');
          var decBtn = qtyWrap.querySelector('[data-spand-qty-dec]');
          var incBtn = qtyWrap.querySelector('[data-spand-qty-inc]');
          if (qtyInput && decBtn && incBtn) {
            decBtn.addEventListener(
              'click',
              function () {
                var val = parseInt(qtyInput.value, 10) || 1;
                qtyInput.value = String(Math.max(1, val - 1));
              },
              listenerOpts
            );
            incBtn.addEventListener(
              'click',
              function () {
                var val = parseInt(qtyInput.value, 10) || 1;
                qtyInput.value = String(val + 1);
              },
              listenerOpts
            );
          }
        }

        var stickyBar = sectionEl.querySelector('[data-spand-sticky-atc]');
        var mainBuy = sectionEl.querySelector('[data-spand-main-buy]');
        if (stickyBar && mainBuy && 'IntersectionObserver' in window) {
          var stickyObs = new IntersectionObserver(
            function (entries) {
              stickyBar.hidden = entries[0].isIntersecting;
            },
            { threshold: 0 }
          );
          stickyObs.observe(mainBuy);
        }

        var variantsScript = sectionEl.querySelector('[data-spand-product-variants]');
        var picker = sectionEl.querySelector('[data-spand-variant-picker]');
        if (!variantsScript || !picker) return;

        var variants = [];
        try {
          variants = JSON.parse(variantsScript.textContent || '[]');
        } catch (err) {
          return;
        }
        if (!variants.length) return;

        var moneyFormat = sectionEl.getAttribute('data-money-format') || '${{amount}}';
        var idInput = sectionEl.querySelector('[data-spand-variant-id-input]');
        var priceEl = sectionEl.querySelector('[data-spand-price]');
        var compareEl = sectionEl.querySelector('[data-spand-compare-price]');
        var unitPriceEl = sectionEl.querySelector('[data-spand-unit-price]');
        var unitMapScript = sectionEl.querySelector('[data-spand-unit-price-map]');
        var unitMap = {};
        if (unitMapScript) {
          try {
            unitMap = JSON.parse(unitMapScript.textContent || '{}');
          } catch (uErr) {
            unitMap = {};
          }
        }
        var stockEl = sectionEl.querySelector('[data-spand-stock-badge]');
        var atcBtn = sectionEl.querySelector('[data-spand-atc-btn]');
        var stickyVariantEl = sectionEl.querySelector('[data-spand-sticky-variant]');
        var stickyPriceEl = sectionEl.querySelector('[data-spand-sticky-price]');
        var stickySelect = sectionEl.querySelector('[data-spand-sticky-variant-select]');
        var stickyThumbImg = sectionEl.querySelector('[data-spand-sticky-thumb] img');
        var stickyBtn = sectionEl.querySelector('[data-spand-sticky-submit]');
        var optionGroups = picker.querySelectorAll('[data-option-index]');

        var onOptionChange = function () {
          var selectedOptions = [];
          var selectedColorHandle = '';

          for (var g = 0; g < optionGroups.length; g += 1) {
            var checked = optionGroups[g].querySelector('[data-spand-option-input]:checked');
            if (checked) {
              selectedOptions.push(checked.value);
              var labelVal = optionGroups[g].querySelector('[data-spand-option-value]');
              if (labelVal) labelVal.textContent = checked.value;
              if (optionGroups[g].getAttribute('data-is-color') === 'true') {
                selectedColorHandle = checked.getAttribute('data-color-handle') || '';
              }
            }
          }

          if (selectedColorHandle) {
            filterGalleryByColor(selectedColorHandle);
          }

          var match = null;
          for (var v = 0; v < variants.length; v += 1) {
            var variant = variants[v];
            var allMatch = true;
            for (var o = 0; o < selectedOptions.length; o += 1) {
              if (variant.options[o] !== selectedOptions[o]) {
                allMatch = false;
                break;
              }
            }
            if (allMatch) {
              match = variant;
              break;
            }
          }

          if (!match) return;

          var formattedPrice = formatMoney(match.price, moneyFormat);
          if (idInput) idInput.value = String(match.id);
          if (priceEl) priceEl.textContent = formattedPrice;

          if (compareEl) {
            if (match.compare_at_price && match.compare_at_price > match.price) {
              compareEl.textContent = formatMoney(match.compare_at_price, moneyFormat);
              compareEl.hidden = false;
            } else {
              compareEl.hidden = true;
            }
          }

          if (unitPriceEl) {
            var formattedUnit = unitMap[String(match.id)];
            if (formattedUnit) {
              unitPriceEl.textContent = formattedUnit;
              unitPriceEl.hidden = false;
            } else {
              unitPriceEl.hidden = true;
            }
          }

          if (stockEl) {
            stockEl.textContent = match.available ? 'In stock' : 'Sold out';
          }

          if (atcBtn) {
            atcBtn.disabled = !match.available;
            atcBtn.textContent = match.available ? 'Add to cart · ' + formattedPrice : 'Sold out';
          }

          if (stickyVariantEl) {
            stickyVariantEl.textContent = match.title + ' · ' + formattedPrice;
          }

          if (stickyPriceEl) {
            stickyPriceEl.textContent = formattedPrice;
          }

          if (stickySelect && stickySelect.value !== String(match.id)) {
            stickySelect.value = String(match.id);
          }

          if (stickyThumbImg && match.featured_image && match.featured_image.src) {
            stickyThumbImg.removeAttribute('srcset');
            stickyThumbImg.src = match.featured_image.src;
          }

          if (stickyBtn) {
            stickyBtn.disabled = !match.available;
            stickyBtn.textContent = match.available ? 'Add to cart' : 'Sold out';
          }

          var activeMode = gallery ? gallery.getAttribute('data-active-gallery-mode') : galleryLayout;
          if (match.featured_media && match.featured_media.id && (activeMode === 'thumbnails' || activeMode === 'thumbnails_left' || activeMode === 'slider' || activeMode === 'peek')) {
            var thumb = sectionEl.querySelector(
              '[data-spand-thumb-target="' + match.featured_media.id + '"]'
            );
            if (thumb && !thumb.hidden) thumb.click();
          }

          if (window.history && typeof window.history.replaceState === 'function') {
            var url = new URL(window.location.href);
            url.searchParams.set('variant', String(match.id));
            window.history.replaceState({}, '', url.toString());
          }
        };

        if (stickySelect) {
          stickySelect.addEventListener(
            'change',
            function () {
              var pickedId = stickySelect.value;
              var chosenVariant = null;
              for (var sv = 0; sv < variants.length; sv += 1) {
                if (String(variants[sv].id) === pickedId) {
                  chosenVariant = variants[sv];
                  break;
                }
              }
              if (!chosenVariant) return;

              for (var og = 0; og < optionGroups.length; og += 1) {
                var optInputs = optionGroups[og].querySelectorAll('[data-spand-option-input]');
                for (var oi = 0; oi < optInputs.length; oi += 1) {
                  if (optInputs[oi].value === chosenVariant.options[og]) {
                    optInputs[oi].checked = true;
                  }
                }
              }
              onOptionChange();
            },
            listenerOpts
          );
        }

        var inputs = picker.querySelectorAll('[data-spand-option-input]');
        for (var p = 0; p < inputs.length; p += 1) {
          inputs[p].addEventListener('change', onOptionChange, listenerOpts);
        }

        var recipientToggle = sectionEl.querySelector('[data-spand-recipient-checkbox]');
        var recipientFields = sectionEl.querySelector('[data-spand-recipient-fields]');
        if (recipientToggle && recipientFields) {
          recipientToggle.addEventListener(
            'change',
            function () {
              recipientFields.hidden = !recipientToggle.checked;
            },
            listenerOpts
          );
        }

        var shareBtn = sectionEl.querySelector('[data-spand-share-btn]');
        if (shareBtn) {
          shareBtn.addEventListener(
            'click',
            function () {
              var shareUrl = shareBtn.getAttribute('data-share-url') || window.location.href;
              var shareTitle = shareBtn.getAttribute('data-share-title') || document.title;
              var copiedText = shareBtn.getAttribute('data-copied-label') || 'Link copied';
              var labelSpan = shareBtn.querySelector('[data-spand-share-label]');
              var originalLabel = labelSpan ? labelSpan.textContent : 'Share';

              if (navigator.share) {
                navigator.share({ title: shareTitle, url: shareUrl }).catch(function () {});
                return;
              }

              if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(shareUrl).then(function () {
                  if (!labelSpan) return;
                  labelSpan.textContent = copiedText;
                  window.setTimeout(function () {
                    labelSpan.textContent = originalLabel;
                  }, 2200);
                }).catch(function () {});
              }
            },
            listenerOpts
          );
        }
      })(sections[i]);
    }
  }

  /**
   * Initialize GSAP ScrollTrigger horizontal pinned lookbook sections.
   * @param {Document|Element} root
   */
  function initHorizontalLookbook(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var sections = root.querySelectorAll('[data-spand-horizontal-scroll]');
    if (!sections.length) return;

    for (var i = 0; i < sections.length; i += 1) {
      (function (sectionEl) {
        var pinEl = sectionEl.querySelector('[data-spand-horizontal-pin]');
        var track = sectionEl.querySelector('[data-spand-horizontal-track]');
        var viewport = sectionEl.querySelector('.spand-horizontal__viewport');
        var progressBar = sectionEl.querySelector('[data-spand-horizontal-progress]');
        var counter = sectionEl.querySelector('[data-spand-horizontal-counter]');
        var prevBtn = sectionEl.querySelector('[data-spand-horizontal-prev]');
        var nextBtn = sectionEl.querySelector('[data-spand-horizontal-next]');
        if (!pinEl || !track || !viewport) return;

        var cards = track.querySelectorAll('.spand-horizontal__card');
        var totalCards = cards.length;
        var stInstance = null;

        var updateIndicator = function (progress) {
          if (progressBar) {
            progressBar.style.transform = 'scaleX(' + Math.max(0.12, progress) + ')';
          }
          if (counter && totalCards > 0) {
            var current = Math.min(totalCards, Math.max(1, Math.round(progress * (totalCards - 1)) + 1));
            counter.textContent =
              (current < 10 ? '0' + current : String(current)) +
              ' / ' +
              (totalCards < 10 ? '0' + totalCards : String(totalCards));
          }
        };

        var canPinDesktop =
          sectionEl.getAttribute('data-pin-desktop') !== 'false' &&
          !isReducedMotion() &&
          typeof window.gsap !== 'undefined' &&
          typeof window.ScrollTrigger !== 'undefined' &&
          window.innerWidth >= 1024;

        if (canPinDesktop) {
          window.gsap.registerPlugin(window.ScrollTrigger);
          var ctx = window.gsap.context(function () {
            var getDistance = function () {
              return Math.max(0, track.scrollWidth - viewport.clientWidth + 64);
            };
            if (getDistance() <= 0) return;

            sectionEl.setAttribute('data-gsap-active', 'true');
            var tween = window.gsap.to(track, {
              x: function () {
                return -getDistance();
              },
              ease: 'none',
              scrollTrigger: {
                trigger: sectionEl,
                pin: pinEl,
                scrub: 1,
                anticipatePin: 1,
                invalidateOnRefresh: true,
                end: function () {
                  return '+=' + getDistance();
                },
                onUpdate: function (self) {
                  updateIndicator(self.progress);
                }
              }
            });
            stInstance = tween.scrollTrigger;
          }, sectionEl);
          sectionGsapContexts.set(sectionEl, ctx);
        } else {
          viewport.addEventListener(
            'scroll',
            function () {
              var maxScroll = Math.max(1, viewport.scrollWidth - viewport.clientWidth);
              updateIndicator(Math.min(1, Math.max(0, viewport.scrollLeft / maxScroll)));
            },
            listenerOpts
          );
        }

        var stepLookbook = function (dir) {
          var firstCard = cards[0];
          var stepPx = firstCard ? firstCard.getBoundingClientRect().width + 32 : 380;
          if (stInstance) {
            var targetY = window.scrollY + dir * stepPx;
            targetY = Math.max(stInstance.start, Math.min(stInstance.end, targetY));
            window.scrollTo({ top: targetY, behavior: 'smooth' });
          } else {
            viewport.scrollBy({ left: dir * stepPx, behavior: 'smooth' });
          }
        };

        if (prevBtn) {
          prevBtn.addEventListener(
            'click',
            function () {
              stepLookbook(-1);
            },
            listenerOpts
          );
        }
        if (nextBtn) {
          nextBtn.addEventListener(
            'click',
            function () {
              stepLookbook(1);
            },
            listenerOpts
          );
        }
      })(sections[i]);
    }
  }

  /**
   * Initialize tabbed featured collection switchers.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initTabbedCollections(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var sections = root.querySelectorAll('[data-spand-tabbed-collection]');

    for (var i = 0; i < sections.length; i += 1) {
      (function (sec) {
        var tabs = sec.querySelectorAll('[data-spand-collection-tab]');
        var panels = sec.querySelectorAll('[data-spand-collection-panel]');
        var viewAllBtn = sec.querySelector('[data-spand-tab-view-all]');
        if (!tabs.length || !panels.length) return;

        for (var t = 0; t < tabs.length; t += 1) {
          tabs[t].addEventListener(
            'click',
            function (event) {
              var tabBtn = event.currentTarget;
              var idx = tabBtn.getAttribute('data-spand-collection-tab');
              var nextUrl = tabBtn.getAttribute('data-tab-url');
              if (viewAllBtn && nextUrl) {
                viewAllBtn.setAttribute('href', nextUrl);
              }
              for (var k = 0; k < tabs.length; k += 1) {
                var active = tabs[k] === tabBtn;
                tabs[k].classList.toggle('is-active', active);
                tabs[k].setAttribute('aria-selected', active ? 'true' : 'false');
              }
              for (var p = 0; p < panels.length; p += 1) {
                var show = panels[p].getAttribute('data-spand-collection-panel') === idx;
                panels[p].hidden = !show;
                panels[p].classList.toggle('is-active', show);
              }
            },
            listenerOpts
          );
        }
      })(sections[i]);
    }
  }

  /**
   * Initialize interactive Shop the Look hotspots.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initShopTheLook(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var sections = root.querySelectorAll('[data-spand-shop-look]');

    for (var i = 0; i < sections.length; i += 1) {
      (function (sec) {
        var btns = sec.querySelectorAll('[data-spand-hotspot-btn]');
        var cards = sec.querySelectorAll('[data-spand-hotspot-card]');
        if (!btns.length || !cards.length) return;

        for (var b = 0; b < btns.length; b += 1) {
          btns[b].addEventListener(
            'click',
            function (event) {
              var idx = event.currentTarget.getAttribute('data-spand-hotspot-btn');
              for (var k = 0; k < btns.length; k += 1) {
                var active = btns[k] === event.currentTarget;
                btns[k].classList.toggle('is-active', active);
                btns[k].setAttribute('aria-pressed', active ? 'true' : 'false');
              }
              for (var c = 0; c < cards.length; c += 1) {
                var show = cards[c].getAttribute('data-spand-hotspot-card') === idx;
                cards[c].classList.toggle('is-active', show);
              }
            },
            listenerOpts
          );
        }
      })(sections[i]);
    }
  }

  /**
   * Initialize PLP sort selector and column switcher.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initCollectionToolbar(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var collections = root.querySelectorAll('[data-spand-collection]');

    for (var i = 0; i < collections.length; i += 1) {
      (function (sec) {
        var sortSelect = sec.querySelector('[data-spand-sort-select]');
        if (sortSelect && sortSelect.form) {
          sortSelect.addEventListener(
            'change',
            function () {
              sortSelect.form.submit();
            },
            listenerOpts
          );
        }

        var sidebarForm = sec.querySelector('[data-spand-sidebar-filters]');
        if (sidebarForm) {
          var sidebarChecks = sidebarForm.querySelectorAll('input[type="checkbox"]');
          for (var sc = 0; sc < sidebarChecks.length; sc += 1) {
            sidebarChecks[sc].addEventListener(
              'change',
              function () {
                sidebarForm.submit();
              },
              listenerOpts
            );
          }
        }

        var grid = sec.querySelector('[data-spand-collection-grid]');
        var colBtns = sec.querySelectorAll('[data-spand-grid-cols]');
        if (grid && colBtns.length) {
          for (var c = 0; c < colBtns.length; c += 1) {
            colBtns[c].addEventListener(
              'click',
              function (event) {
                var cols = event.currentTarget.getAttribute('data-spand-grid-cols');
                grid.classList.remove('spand-grid--2', 'spand-grid--3', 'spand-grid--4');
                grid.classList.add('spand-grid--' + cols);
                for (var k = 0; k < colBtns.length; k += 1) {
                  colBtns[k].classList.toggle('is-active', colBtns[k] === event.currentTarget);
                }
              },
              listenerOpts
            );
          }
        }

        var params = new URLSearchParams(window.location.search);
        var colorParam = (params.get('color') || '').trim().toLowerCase();
        if (colorParam && grid) {
          var colItems = grid.querySelectorAll('.spand-collection__item');
          var visibleCount = 0;
          for (var ci = 0; ci < colItems.length; ci += 1) {
            var tokens = (colItems[ci].getAttribute('data-spand-color-tokens') || '').toLowerCase();
            var match = tokens.indexOf(colorParam) !== -1;
            colItems[ci].hidden = !match;
            if (match) {
              visibleCount += 1;
              var swatches = colItems[ci].querySelectorAll('[data-spand-card-swatch]');
              for (var sw = 0; sw < swatches.length; sw += 1) {
                var val = (swatches[sw].getAttribute('data-swatch-value') || '').toLowerCase();
                if (val.indexOf(colorParam) !== -1) {
                  swatches[sw].click();
                  break;
                }
              }
            }
          }
          var promoEl = grid.querySelector('.spand-plp-promo');
          if (promoEl) promoEl.hidden = true;
          var countEl = sec.querySelector('.spand-collection__count');
          if (countEl) countEl.textContent = String(visibleCount) + ' pieces';
          var filtersBar = sec.querySelector('[data-spand-active-filters]');
          if (filtersBar) {
            var chip = document.createElement('a');
            chip.href = window.location.pathname;
            chip.className = 'spand-active-chip';
            var labelSpan = document.createElement('span');
            labelSpan.textContent = 'Color: ' + colorParam.charAt(0).toUpperCase() + colorParam.slice(1);
            var closeSpan = document.createElement('span');
            closeSpan.setAttribute('aria-hidden', 'true');
            closeSpan.innerHTML = '&times;';
            chip.appendChild(labelSpan);
            chip.appendChild(closeSpan);
            filtersBar.appendChild(chip);
          }
        }
      })(collections[i]);
    }
  }

  /**
   * Hydrate native Shopify product recommendations sections asynchronously.
   * @param {Document|Element} root
   */
  function initRecommendations(root) {
    if (!root || typeof root.querySelectorAll !== 'function' || typeof fetch !== 'function') return;

    var containers = root.querySelectorAll('[data-spand-recommendations][data-url]');
    for (var i = 0; i < containers.length; i += 1) {
      (function (container) {
        if (container.dataset.spandLoaded === 'true') return;
        var url = container.getAttribute('data-url');
        if (!url || url.indexOf('product_id=&') !== -1) return;

        container.dataset.spandLoaded = 'true';
        fetch(url)
          .then(function (response) {
            if (!response.ok) throw new Error('Network error');
            return response.text();
          })
          .then(function (html) {
            var wrapper = document.createElement('div');
            wrapper.innerHTML = html;
            var newGrid = wrapper.querySelector('[data-spand-recommendations-grid]');
            var curGrid = container.querySelector('[data-spand-recommendations-grid]');
            if (newGrid && curGrid && newGrid.children.length > 0) {
              curGrid.innerHTML = newGrid.innerHTML;
              initSection(container);
            }
          })
          .catch(function () {});
      })(containers[i]);
    }
  }

  var cartGlobalsBound = false;
  var cartNotifTimer = 0;

  /**
   * Bind SPAND Ajax Cart (Mini Cart Drawer, Notification Bar, and Page fallback).
   */
  function initCartSystemGlobals() {
    if (cartGlobalsBound) return;
    cartGlobalsBound = true;

    var docEl = document.documentElement;
    var moneyFormat = docEl.dataset.spandMoneyFormat || '${{amount}}';
    var cartAddUrl = docEl.dataset.spandCartAddUrl || '/cart/add.js';
    var cartChangeUrl = docEl.dataset.spandCartChangeUrl || '/cart/change.js';
    var cartUpdateUrl = docEl.dataset.spandCartUpdateUrl || '/cart/update.js';
    var shippingThreshold = Number(docEl.dataset.spandShippingThreshold || 0);

    var getCartType = function () {
      var upsellScript = document.querySelector('[data-spand-cart-upsells-data]');
      if (upsellScript && upsellScript.getAttribute('data-cart-type')) {
        return upsellScript.getAttribute('data-cart-type');
      }
      return docEl.dataset.spandCartType || 'drawer';
    };

    var updateCartBadges = function (count) {
      var badges = document.querySelectorAll('[data-spand-cart-count]');
      for (var i = 0; i < badges.length; i += 1) {
        badges[i].textContent = String(count);
        badges[i].hidden = count <= 0;
      }
      var drawerCounts = document.querySelectorAll('[data-spand-cart-drawer-count]');
      for (var j = 0; j < drawerCounts.length; j += 1) {
        drawerCounts[j].textContent = String(count);
      }
      var notifCounts = document.querySelectorAll('[data-spand-notif-count]');
      for (var k = 0; k < notifCounts.length; k += 1) {
        notifCounts[k].textContent = String(count);
      }
    };

    var requestCloseCartDrawer = function (drawer) {
      if (!drawer || !drawer.open || drawer.classList.contains('is-closing')) return;
      if (isReducedMotion()) {
        drawer.close();
        return;
      }
      drawer.classList.add('is-closing');
      drawer.addEventListener(
        'animationend',
        function () {
          drawer.classList.remove('is-closing');
          if (drawer.open) drawer.close();
        },
        { once: true }
      );
    };

    var changeCartLine = function (lineNumber, nextQty, rowEl) {
      if (rowEl) rowEl.classList.add('is-updating');
      return fetch(cartChangeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ line: lineNumber, quantity: Math.max(0, nextQty) })
      })
        .then(function (res) {
          return res.json();
        })
        .then(function (cart) {
          renderCartDrawer(cart);
        })
        .catch(function () {
          if (rowEl) rowEl.classList.remove('is-updating');
        });
    };

    var renderUpsells = function (drawer, cart) {
      var sectionEl = drawer.querySelector('[data-spand-cart-upsells-section]');
      var listEl = drawer.querySelector('[data-spand-cart-upsells-list]');
      var dataScript = document.querySelector('[data-spand-cart-upsells-data]');
      if (!sectionEl || !listEl || !dataScript) return;

      var allUpsells = [];
      try {
        allUpsells = JSON.parse(dataScript.textContent || '[]');
      } catch (err) {
        allUpsells = [];
      }

      var inCartIds = {};
      var items = (cart && cart.items) || [];
      for (var c = 0; c < items.length; c += 1) {
        inCartIds[String(items[c].product_id)] = true;
      }

      var picks = [];
      for (var u = 0; u < allUpsells.length; u += 1) {
        if (!inCartIds[String(allUpsells[u].product_id)]) {
          picks.push(allUpsells[u]);
          if (picks.length >= 3) break;
        }
      }

      listEl.textContent = '';
      if (!picks.length) {
        sectionEl.hidden = true;
        return;
      }

      for (var p = 0; p < picks.length; p += 1) {
        (function (up) {
          var row = document.createElement('div');
          row.className = 'spand-cart-upsell';

          var mediaLink = document.createElement('a');
          mediaLink.href = up.url || '#';
          mediaLink.className = 'spand-cart-upsell__media';
          if (up.image) {
            var img = document.createElement('img');
            img.src = up.image;
            img.alt = up.title || '';
            img.width = 72;
            img.height = 90;
            img.loading = 'lazy';
            mediaLink.appendChild(img);
          }

          var info = document.createElement('div');
          info.className = 'spand-cart-upsell__info';
          var titleLink = document.createElement('a');
          titleLink.href = up.url || '#';
          titleLink.className = 'spand-cart-upsell__title';
          titleLink.textContent = up.title || '';
          var priceSpan = document.createElement('span');
          priceSpan.className = 'spand-cart-upsell__price';
          priceSpan.textContent = formatMoney(up.price, moneyFormat);
          info.appendChild(titleLink);
          info.appendChild(priceSpan);

          var addBtn = document.createElement('button');
          addBtn.type = 'button';
          addBtn.className = 'spand-cart-upsell__add';
          addBtn.textContent = '+ Add';
          addBtn.addEventListener('click', function () {
            addBtn.disabled = true;
            addBtn.textContent = '...';
            fetch(cartAddUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({ items: [{ id: up.variant_id, quantity: 1 }] })
            })
              .then(function () {
                return fetch('/cart.js', { headers: { Accept: 'application/json' } });
              })
              .then(function (r) {
                return r.json();
              })
              .then(function (updatedCart) {
                renderCartDrawer(updatedCart);
              })
              .catch(function () {
                addBtn.disabled = false;
                addBtn.textContent = '+ Add';
              });
          });

          row.appendChild(mediaLink);
          row.appendChild(info);
          row.appendChild(addBtn);
          listEl.appendChild(row);
        })(picks[p]);
      }

      sectionEl.hidden = false;
    };

    var renderCartDrawer = function (cart) {
      if (!cart) return;
      updateCartBadges(cart.item_count || 0);

      var drawer = document.querySelector('[data-spand-cart-drawer]');
      if (!drawer) return;

      var itemsWrap = drawer.querySelector('[data-spand-cart-items]');
      var emptyWrap = drawer.querySelector('[data-spand-cart-empty]');
      var footerEl = drawer.querySelector('[data-spand-cart-footer]');
      var shippingWrap = drawer.querySelector('[data-spand-cart-shipping]');
      var shippingText = drawer.querySelector('[data-spand-cart-shipping-text]');
      var shippingBar = drawer.querySelector('[data-spand-cart-shipping-bar]');
      var subtotalEl = drawer.querySelector('[data-spand-cart-subtotal]');
      var savingsWrap = drawer.querySelector('[data-spand-cart-savings]');
      var savingsEl = drawer.querySelector('[data-spand-cart-savings-amount]');
      var noteEl = drawer.querySelector('[data-spand-cart-note]');

      var hasItems = cart.items && cart.items.length > 0;
      if (emptyWrap) emptyWrap.hidden = hasItems;
      if (footerEl) footerEl.hidden = !hasItems;
      if (itemsWrap) itemsWrap.hidden = !hasItems;

      if (shippingWrap) {
        if (hasItems && shippingThreshold > 0) {
          var remaining = Math.max(0, shippingThreshold - (cart.total_price || 0));
          var pct = Math.min(100, Math.round(((cart.total_price || 0) / shippingThreshold) * 100));
          shippingWrap.hidden = false;
          shippingWrap.classList.toggle('is-unlocked', remaining === 0);
          if (shippingBar) shippingBar.style.width = pct + '%';
          if (shippingText) {
            shippingText.textContent =
              remaining === 0
                ? 'You have unlocked complimentary express shipping ✓'
                : 'Add ' + formatMoney(remaining, moneyFormat) + ' more for complimentary express shipping';
          }
        } else {
          shippingWrap.hidden = true;
        }
      }

      if (itemsWrap) {
        itemsWrap.textContent = '';
        if (hasItems) {
          for (var i = 0; i < cart.items.length; i += 1) {
            (function (item, idx) {
              var row = document.createElement('article');
              row.className = 'spand-mini-item';

              var mediaLink = document.createElement('a');
              mediaLink.href = item.url || '#';
              mediaLink.className = 'spand-mini-item__media';
              if (item.image) {
                var img = document.createElement('img');
                img.src = sizedImageUrl(item.image, 220);
                img.alt = item.product_title || item.title || '';
                img.width = 144;
                img.height = 180;
                img.loading = 'lazy';
                mediaLink.appendChild(img);
              }

              var content = document.createElement('div');
              content.className = 'spand-mini-item__content';

              var top = document.createElement('div');
              top.className = 'spand-mini-item__top';

              var leftMeta = document.createElement('div');
              if (item.vendor) {
                var vendor = document.createElement('div');
                vendor.className = 'spand-mini-item__vendor';
                vendor.textContent = item.vendor;
                leftMeta.appendChild(vendor);
              }
              var titleLink = document.createElement('a');
              titleLink.href = item.url || '#';
              titleLink.className = 'spand-mini-item__title';
              titleLink.textContent = item.product_title || item.title || '';
              leftMeta.appendChild(titleLink);

              if (item.variant_title && item.variant_title !== 'Default Title') {
                var variantEl = document.createElement('p');
                variantEl.className = 'spand-mini-item__variant';
                variantEl.textContent = item.variant_title;
                leftMeta.appendChild(variantEl);
              }

              var prices = document.createElement('div');
              prices.className = 'spand-mini-item__prices';
              var finalPrice = document.createElement('span');
              finalPrice.className = 'spand-mini-item__price';
              finalPrice.textContent = formatMoney(item.final_line_price, moneyFormat);
              prices.appendChild(finalPrice);
              if (item.original_line_price > item.final_line_price) {
                var compare = document.createElement('span');
                compare.className = 'spand-mini-item__compare';
                compare.textContent = formatMoney(item.original_line_price, moneyFormat);
                prices.appendChild(compare);
              }

              top.appendChild(leftMeta);
              top.appendChild(prices);

              var bottom = document.createElement('div');
              bottom.className = 'spand-mini-item__bottom';

              var qtyBox = document.createElement('div');
              qtyBox.className = 'spand-mini-qty';
              var decBtn = document.createElement('button');
              decBtn.type = 'button';
              decBtn.className = 'spand-mini-qty__btn';
              decBtn.setAttribute('aria-label', 'Decrease quantity');
              decBtn.textContent = '−';
              decBtn.addEventListener('click', function () {
                changeCartLine(idx + 1, item.quantity - 1, row);
              });

              var qtyVal = document.createElement('span');
              qtyVal.className = 'spand-mini-qty__val';
              qtyVal.textContent = String(item.quantity);

              var incBtn = document.createElement('button');
              incBtn.type = 'button';
              incBtn.className = 'spand-mini-qty__btn';
              incBtn.setAttribute('aria-label', 'Increase quantity');
              incBtn.textContent = '+';
              incBtn.addEventListener('click', function () {
                changeCartLine(idx + 1, item.quantity + 1, row);
              });

              qtyBox.appendChild(decBtn);
              qtyBox.appendChild(qtyVal);
              qtyBox.appendChild(incBtn);

              var removeBtn = document.createElement('button');
              removeBtn.type = 'button';
              removeBtn.className = 'spand-mini-item__remove';
              removeBtn.textContent = 'Remove';
              removeBtn.addEventListener('click', function () {
                changeCartLine(idx + 1, 0, row);
              });

              bottom.appendChild(qtyBox);
              bottom.appendChild(removeBtn);

              content.appendChild(top);
              content.appendChild(bottom);

              row.appendChild(mediaLink);
              row.appendChild(content);
              itemsWrap.appendChild(row);
            })(cart.items[i], i);
          }
        }
      }

      if (subtotalEl) {
        subtotalEl.textContent = formatMoney(cart.total_price, moneyFormat);
      }

      if (savingsWrap && savingsEl) {
        if ((cart.total_discount || 0) > 0) {
          savingsEl.textContent = '−' + formatMoney(cart.total_discount, moneyFormat);
          savingsWrap.hidden = false;
        } else {
          savingsWrap.hidden = true;
        }
      }

      if (noteEl && typeof cart.note === 'string' && document.activeElement !== noteEl) {
        noteEl.value = cart.note;
      }

      renderUpsells(drawer, cart);
    };

    var openMiniCartDrawer = function () {
      var drawer = document.querySelector('[data-spand-cart-drawer]');
      if (!drawer || typeof drawer.showModal !== 'function') return;

      fetch('/cart.js', { headers: { Accept: 'application/json' } })
        .then(function (r) {
          return r.json();
        })
        .then(function (cart) {
          renderCartDrawer(cart);
          if (!drawer.open) {
            drawer.showModal();
          }
        })
        .catch(function () {});
    };

    var refreshCartPage = function (cartData) {
      if (cartData) {
        updateCartBadges(cartData.item_count || 0);
      }
      var pageEl = document.querySelector('[data-spand-cart-page]');
      if (!pageEl) return Promise.resolve();
      var secId = pageEl.getAttribute('data-section-id');
      if (!secId) return Promise.resolve();

      return fetch(window.location.pathname + '?section_id=' + encodeURIComponent(secId), {
        headers: { Accept: 'text/html' }
      })
        .then(function (r) {
          return r.ok ? r.text() : '';
        })
        .then(function (html) {
          if (!html) return;
          var parsed = new DOMParser().parseFromString(html, 'text/html');
          var fresh = parsed.querySelector('[data-spand-cart-page]');
          if (fresh && pageEl.parentNode) {
            pageEl.replaceWith(fresh);
          }
        })
        .catch(function () {});
    };

    var hideNotificationBar = function () {
      var notif = document.querySelector('[data-spand-cart-notif]');
      if (!notif) return;
      notif.classList.remove('is-visible');
      notif.hidden = true;
      if (cartNotifTimer) {
        window.clearTimeout(cartNotifTimer);
        cartNotifTimer = 0;
      }
    };

    var showNotificationBar = function (addedItem, cart) {
      var notif = document.querySelector('[data-spand-cart-notif]');
      if (!notif) return;

      var item = addedItem && addedItem.items && addedItem.items[0] ? addedItem.items[0] : addedItem;
      if (!item && cart && cart.items && cart.items[0]) {
        item = cart.items[0];
      }
      if (!item) return;

      var imgEl = notif.querySelector('[data-spand-notif-img]');
      var titleEl = notif.querySelector('[data-spand-notif-title]');
      var variantEl = notif.querySelector('[data-spand-notif-variant]');
      var priceEl = notif.querySelector('[data-spand-notif-price]');
      var linkEls = notif.querySelectorAll('[data-spand-notif-link], [data-spand-notif-title]');

      if (imgEl && (item.image || (item.featured_image && item.featured_image.url))) {
        imgEl.src = sizedImageUrl(item.image || item.featured_image.url, 160);
        imgEl.alt = item.product_title || item.title || '';
      }
      if (titleEl) {
        titleEl.textContent = item.product_title || item.title || '';
      }
      if (variantEl) {
        var vTitle = item.variant_title && item.variant_title !== 'Default Title' ? item.variant_title : '';
        variantEl.textContent = vTitle;
        variantEl.hidden = !vTitle;
      }
      if (priceEl) {
        var qtyNum = item.quantity || 1;
        var unitMoney = formatMoney(item.final_price || item.price || 0, moneyFormat);
        priceEl.textContent = qtyNum + ' × ' + unitMoney;
      }
      for (var l = 0; l < linkEls.length; l += 1) {
        if (item.url) linkEls[l].setAttribute('href', item.url);
      }

      if (cart) {
        updateCartBadges(cart.item_count || 0);
      }

      if (cartNotifTimer) window.clearTimeout(cartNotifTimer);
      notif.hidden = false;
      notif.classList.remove('is-visible');
      void notif.offsetWidth;
      notif.classList.add('is-visible');
      cartNotifTimer = window.setTimeout(hideNotificationBar, 6500);
    };

    document.addEventListener('click', function (event) {
      var cartTrigger = event.target.closest('[data-spand-cart-trigger]');
      if (cartTrigger && getCartType() === 'drawer') {
        event.preventDefault();
        openMiniCartDrawer();
        return;
      }

      var pageQtyBtn = event.target.closest('[data-spand-cart-page-qty]');
      if (pageQtyBtn) {
        var lineNum = parseInt(pageQtyBtn.getAttribute('data-line') || '0', 10);
        var targetQty = Math.max(0, parseInt(pageQtyBtn.getAttribute('data-quantity') || '0', 10));
        var cartRow = pageQtyBtn.closest('[data-spand-cart-row]');
        if (cartRow) cartRow.classList.add('is-updating');
        fetch(cartChangeUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ line: lineNum, quantity: targetQty })
        })
          .then(function (r) {
            return r.json();
          })
          .then(refreshCartPage)
          .catch(function () {
            if (cartRow) cartRow.classList.remove('is-updating');
          });
        return;
      }

      var pageRemoveLink = event.target.closest('[data-spand-cart-page-remove]');
      if (pageRemoveLink) {
        event.preventDefault();
        var remLine = parseInt(pageRemoveLink.getAttribute('data-line') || '0', 10);
        var remRow = pageRemoveLink.closest('[data-spand-cart-row]');
        if (remRow) remRow.classList.add('is-updating');
        fetch(cartChangeUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ line: remLine, quantity: 0 })
        })
          .then(function (r) {
            return r.json();
          })
          .then(refreshCartPage)
          .catch(function () {
            if (remRow) remRow.classList.remove('is-updating');
          });
        return;
      }

      if (event.target.closest('[data-spand-cart-drawer-close]') || event.target.closest('[data-spand-cart-continue]')) {
        var openDrawer = document.querySelector('[data-spand-cart-drawer]');
        requestCloseCartDrawer(openDrawer);
        return;
      }

      if (event.target.closest('[data-spand-cart-notif-close]')) {
        hideNotificationBar();
        return;
      }

      var drawerEl = document.querySelector('[data-spand-cart-drawer]');
      if (drawerEl && drawerEl.open && event.target === drawerEl) {
        requestCloseCartDrawer(drawerEl);
      }
    });

    document.addEventListener('cancel', function (event) {
      if (event.target && event.target.hasAttribute('data-spand-cart-drawer')) {
        event.preventDefault();
        requestCloseCartDrawer(event.target);
      }
    }, true);

    var notifBarEl = document.querySelector('[data-spand-cart-notif]');
    if (notifBarEl) {
      notifBarEl.addEventListener('mouseenter', function () {
        if (cartNotifTimer) {
          window.clearTimeout(cartNotifTimer);
          cartNotifTimer = 0;
        }
      });
      notifBarEl.addEventListener('mouseleave', function () {
        if (!notifBarEl.hidden && !cartNotifTimer) {
          cartNotifTimer = window.setTimeout(hideNotificationBar, 3500);
        }
      });
    }

    var noteSaveTimer = 0;
    document.addEventListener('input', function (event) {
      var noteField = event.target.closest('[data-spand-cart-note]');
      if (!noteField) return;
      if (noteSaveTimer) window.clearTimeout(noteSaveTimer);
      var statusEl = document.querySelector('[data-spand-cart-note-status]');
      if (statusEl) statusEl.textContent = 'Saving...';
      noteSaveTimer = window.setTimeout(function () {
        fetch(cartUpdateUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ note: noteField.value })
        })
          .then(function () {
            if (statusEl) statusEl.textContent = 'Saved';
          })
          .catch(function () {
            if (statusEl) statusEl.textContent = '';
          });
      }, 450);
    });

    document.addEventListener('change', function (event) {
      var pageQtyInput = event.target.closest('[data-spand-cart-page-input]');
      if (!pageQtyInput) return;
      var lineNum = parseInt(pageQtyInput.getAttribute('data-line') || '0', 10);
      var targetQty = Math.max(0, parseInt(pageQtyInput.value || '0', 10));
      var cartRow = pageQtyInput.closest('[data-spand-cart-row]');
      if (cartRow) cartRow.classList.add('is-updating');
      fetch(cartChangeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ line: lineNum, quantity: targetQty })
      })
        .then(function (r) {
          return r.json();
        })
        .then(refreshCartPage)
        .catch(function () {
          if (cartRow) cartRow.classList.remove('is-updating');
        });
    });

    document.addEventListener('submit', function (event) {
      var form = event.target;
      if (!form || form.tagName !== 'FORM') return;
      var action = form.getAttribute('action') || '';
      if (action.indexOf('/cart/add') === -1) return;

      var isCartPageAdd = form.hasAttribute('data-spand-cart-page-add') || Boolean(document.querySelector('[data-spand-cart-page]'));
      var mode = getCartType();
      if (mode === 'page' && !isCartPageAdd) return;

      if (event.submitter && (event.submitter.name === 'checkout' || event.submitter.closest('.shopify-payment-button'))) {
        return;
      }
      if (form.querySelector('input[name="return_to"][value*="checkout"]')) {
        return;
      }

      event.preventDefault();
      if (form.dataset.spandAdding === 'true') return;
      form.dataset.spandAdding = 'true';

      var prevError = form.querySelector('.spand-atc-error');
      if (prevError) prevError.remove();

      var submitBtn = event.submitter || form.querySelector('[type="submit"], [data-spand-atc-btn]');
      var stickyBtn = document.querySelector('[data-spand-sticky-submit]');
      var activeFormId = form.getAttribute('id');
      var matchingExternalSticky = activeFormId ? document.querySelector('[data-spand-sticky-submit][form="' + activeFormId + '"]') : null;

      var setBusy = function (busy) {
        if (submitBtn) submitBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
        if (matchingExternalSticky && matchingExternalSticky !== submitBtn) {
          matchingExternalSticky.setAttribute('aria-busy', busy ? 'true' : 'false');
        }
        if (stickyBtn && stickyBtn === event.submitter) {
          stickyBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
        }
      };
      setBusy(true);

      var formData = new FormData(form);
      fetch(cartAddUrl, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData
      })
        .then(function (res) {
          return res.json().then(function (data) {
            if (!res.ok) {
              var err = new Error(data.description || data.message || 'Unable to add item to bag.');
              throw err;
            }
            return data;
          });
        })
        .then(function (addedPayload) {
          return fetch('/cart.js', { headers: { Accept: 'application/json' } })
            .then(function (r) {
              return r.json();
            })
            .then(function (cart) {
              var openQuickView = document.querySelector('.spand-quick-view-dialog[open]');
              if (openQuickView && typeof openQuickView.close === 'function') {
                openQuickView.close();
              }
              var openSizeAsk = form.querySelector('[data-spand-size-ask]:not([hidden])');
              if (openSizeAsk) openSizeAsk.hidden = true;

              if (isCartPageAdd) {
                return refreshCartPage(cart);
              } else if (mode === 'notification') {
                showNotificationBar(addedPayload, cart);
              } else {
                renderCartDrawer(cart);
                var drawer = document.querySelector('[data-spand-cart-drawer]');
                if (drawer && typeof drawer.showModal === 'function' && !drawer.open) {
                  drawer.showModal();
                }
              }
            });
        })
        .catch(function (err) {
          var errBox = document.createElement('p');
          errBox.className = 'spand-atc-error';
          errBox.setAttribute('role', 'alert');
          errBox.textContent = (err && err.message) || 'Could not add to bag. Please try again.';
          form.appendChild(errBox);
        })
        .finally(function () {
          form.dataset.spandAdding = 'false';
          setBusy(false);
        });
    });

    window.addEventListener('pageshow', function (event) {
      if (event.persisted) {
        fetch('/cart.js', { headers: { Accept: 'application/json' } })
          .then(function (r) {
            return r.json();
          })
          .then(function (cart) {
            updateCartBadges((cart && cart.item_count) || 0);
          })
          .catch(function () {});
      }
    });
  }

  /**
   * Handle in-page full-screen article detail view on /blogs/news?story=<slug> when no articles are seeded.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initBlogDetailRouter(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var blogSec = root.querySelector('[data-spand-blog-section]');
    if (!blogSec) return;

    var indexWrap = blogSec.querySelector('[data-spand-blog-index]');
    var detailViews = blogSec.querySelectorAll('[data-spand-blog-detail]');
    if (!detailViews.length) return;

    var initialTitle = document.title;

    if (!indexWrap) {
      var activeSingle = blogSec.querySelector('[data-spand-blog-detail]:not([hidden])');
      if (activeSingle) {
        var singleTitle = activeSingle.getAttribute('data-spand-detail-title');
        if (singleTitle) document.title = singleTitle;
      }
      return;
    }

    var applyStoryFromUrl = function (shouldScroll) {
      var slug = '';
      var pathParts = (window.location.pathname || '').replace(/\/+$/, '').split('/');
      var lastPart = pathParts.length ? pathParts[pathParts.length - 1] : '';

      for (var p = 0; p < detailViews.length; p += 1) {
        if (detailViews[p].getAttribute('data-spand-blog-detail') === lastPart) {
          slug = lastPart;
          break;
        }
      }

      if (!slug) {
        try {
          slug = new URLSearchParams(window.location.search).get('story') || '';
        } catch (err) {
          slug = '';
        }
      }

      var matched = null;
      if (slug) {
        for (var i = 0; i < detailViews.length; i += 1) {
          if (detailViews[i].getAttribute('data-spand-blog-detail') === slug) {
            matched = detailViews[i];
            break;
          }
        }
      }

      indexWrap.hidden = Boolean(matched);
      for (var d = 0; d < detailViews.length; d += 1) {
        detailViews[d].hidden = detailViews[d] !== matched;
      }

      if (matched) {
        var detailTitle = matched.getAttribute('data-spand-detail-title');
        if (detailTitle) document.title = detailTitle;
      } else {
        document.title = initialTitle;
      }

      if (shouldScroll) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    var listenerOpts = signal ? { signal: signal } : undefined;
    var storyLinks = blogSec.querySelectorAll('[data-spand-story-link]');
    for (var l = 0; l < storyLinks.length; l += 1) {
      storyLinks[l].addEventListener(
        'click',
        function (event) {
          var link = event.currentTarget;
          var targetSlug = link.getAttribute('data-spand-story-link');
          if (!targetSlug || !window.history || typeof window.history.pushState !== 'function') return;
          event.preventDefault();
          var targetUrl = link.getAttribute('href') || ('/blogs/news/' + targetSlug);
          window.history.pushState({}, '', targetUrl);
          applyStoryFromUrl(true);
        },
        listenerOpts
      );
    }

    var backLinks = blogSec.querySelectorAll('[data-spand-story-back]');
    for (var b = 0; b < backLinks.length; b += 1) {
      backLinks[b].addEventListener(
        'click',
        function (event) {
          if (!window.history || typeof window.history.pushState !== 'function') return;
          event.preventDefault();
          var backUrl = event.currentTarget.getAttribute('href') || '/blogs/news';
          window.history.pushState({}, '', backUrl);
          applyStoryFromUrl(true);
        },
        listenerOpts
      );
    }

    window.addEventListener(
      'popstate',
      function () {
        applyStoryFromUrl(false);
      },
      listenerOpts
    );

    applyStoryFromUrl(false);
  }

  /**
   * Initialize all SPAND modules within a section or document root.
   * @param {Document|Element} root
   */
  function initSection(root) {
    if (!root) return;

    destroySection(root);

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    if (controller) {
      sectionControllers.set(root, controller);
    }

    var signal = controller ? controller.signal : undefined;
    initCartSystemGlobals();
    initRevealObserver(root);
    initHeaderNavigation(root, signal);
    initHeaderTransparent(root, signal);
    initAnnouncementBar(root, signal);
    initHeroSlider(root, signal);
    initBeforeAfter(root, signal);
    initPressQuotes(root, signal);
    initDeliveryEstimate(root);
    initQuickView(root, signal);
    initProductCards(root, signal);
    initProductGallery(root, signal);
    initProductSection(root, signal);
    initHorizontalLookbook(root, signal);
    initTabbedCollections(root, signal);
    initShopTheLook(root, signal);
    initCollectionToolbar(root, signal);
    initShopByColor(root, signal);
    initPredictiveSearch(root, signal);
    initBlogDetailRouter(root, signal);
    var localeSelects = root.querySelectorAll('[data-spand-localization-select]');
    for (var ls = 0; ls < localeSelects.length; ls += 1) {
      localeSelects[ls].addEventListener(
        'change',
        function (event) {
          var lForm = event.currentTarget.form;
          if (lForm) lForm.submit();
        },
        signal ? { signal: signal } : undefined
      );
    }

    initRecommendations(root);
  }

  /**
   * Sync transparent homepage header height and scrolled/menu-open states.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initHeaderTransparent(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var header = document.querySelector('[data-spand-transparent-header="true"]');
    if (!header) return;

    var sectionWrapper = header.closest('.shopify-section') || header.closest('.spand-header-section');
    var syncHeight = function () {
      var h = header.offsetHeight;
      if (sectionWrapper && h > 0) {
        sectionWrapper.style.setProperty('--spand-header-height', h + 'px');
      }
    };

    var syncScroll = function () {
      var ann = document.querySelector('.spand-announcement-section');
      var threshold = ann ? Math.max(16, ann.offsetHeight) : 32;
      var scrolled = (window.scrollY || window.pageYOffset || 0) >= threshold;
      header.classList.toggle('is-scrolled', scrolled);
    };

    var syncMenuOpen = function () {
      var openDetails = header.querySelector('details[open]');
      header.classList.toggle('has-open-menu', Boolean(openDetails));
    };

    syncHeight();
    syncScroll();
    syncMenuOpen();

    var listenerOpts = signal ? { signal: signal } : undefined;
    window.addEventListener('scroll', syncScroll, signal ? { passive: true, signal: signal } : { passive: true });
    window.addEventListener('resize', syncHeight, listenerOpts);

    var details = header.querySelectorAll('details');
    for (var d = 0; d < details.length; d += 1) {
      details[d].addEventListener('toggle', syncMenuOpen, listenerOpts);
    }
  }

  /**
   * Initialize multi-message announcement bar prev/next cycling.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initAnnouncementBar(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var bars = root.querySelectorAll('[data-spand-announcement-bar]');
    for (var i = 0; i < bars.length; i += 1) {
      (function (bar) {
        var slides = bar.querySelectorAll('[data-spand-ann-slide]');
        if (slides.length < 2) return;

        var current = 0;
        var prevBtn = bar.querySelector('[data-spand-ann-prev]');
        var nextBtn = bar.querySelector('[data-spand-ann-next]');
        var delaySec = parseInt(bar.getAttribute('data-autoplay-seconds') || '5', 10);

        function show(idx) {
          current = (idx + slides.length) % slides.length;
          for (var s = 0; s < slides.length; s += 1) {
            var active = s === current;
            slides[s].hidden = !active;
            slides[s].classList.toggle('is-active', active);
          }
        }

        if (prevBtn) {
          prevBtn.addEventListener('click', function () { show(current - 1); }, listenerOpts);
        }
        if (nextBtn) {
          nextBtn.addEventListener('click', function () { show(current + 1); }, listenerOpts);
        }

        if (delaySec > 0 && !(reducedMotionQuery && reducedMotionQuery.matches)) {
          var timer = window.setInterval(function () {
            if (!bar.matches(':hover')) {
              show(current + 1);
            }
          }, delaySec * 1000);
          if (signal) {
            signal.addEventListener('abort', function () { window.clearInterval(timer); });
          }
        }
      })(bars[i]);
    }
  }

  /**
   * Initialize multi-slide hero carousel controls and bottom scroll cue.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initHeroSlider(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var scrollBtns = root.querySelectorAll('[data-spand-hero-scroll]');
    for (var sb = 0; sb < scrollBtns.length; sb += 1) {
      scrollBtns[sb].addEventListener(
        'click',
        function (event) {
          var hero = event.currentTarget.closest('.spand-hero');
          if (!hero) return;
          var top = hero.getBoundingClientRect().bottom + (window.scrollY || window.pageYOffset || 0) - 64;
          window.scrollTo({
            top: Math.max(0, top),
            behavior: reducedMotionQuery && reducedMotionQuery.matches ? 'auto' : 'smooth'
          });
        },
        listenerOpts
      );
    }

    var sliders = root.querySelectorAll('[data-spand-hero-slider]');
    for (var i = 0; i < sliders.length; i += 1) {
      (function (slider) {
        var slides = slider.querySelectorAll('[data-spand-hero-slide]');
        if (slides.length < 2) return;

        var dots = slider.querySelectorAll('[data-spand-hero-dot]');
        var prevBtn = slider.querySelector('[data-spand-hero-prev]');
        var nextBtn = slider.querySelector('[data-spand-hero-next]');
        var current = 0;
        var delaySec = parseInt(slider.getAttribute('data-autoplay-seconds') || '6', 10);

        function goTo(idx) {
          current = (idx + slides.length) % slides.length;
          for (var s = 0; s < slides.length; s += 1) {
            slides[s].classList.toggle('is-active', s === current);
          }
          for (var d = 0; d < dots.length; d += 1) {
            var active = d === current;
            dots[d].classList.toggle('is-active', active);
            dots[d].setAttribute('aria-selected', active ? 'true' : 'false');
          }
        }

        if (prevBtn) {
          prevBtn.addEventListener('click', function () { goTo(current - 1); }, listenerOpts);
        }
        if (nextBtn) {
          nextBtn.addEventListener('click', function () { goTo(current + 1); }, listenerOpts);
        }
        for (var k = 0; k < dots.length; k += 1) {
          dots[k].addEventListener(
            'click',
            function (event) {
              var idx = parseInt(event.currentTarget.getAttribute('data-spand-hero-dot') || '0', 10);
              goTo(idx);
            },
            listenerOpts
          );
        }

        if (delaySec > 0 && !(reducedMotionQuery && reducedMotionQuery.matches)) {
          var timer = window.setInterval(function () {
            if (!slider.matches(':hover') && !slider.contains(document.activeElement)) {
              goTo(current + 1);
            }
          }, delaySec * 1000);
          if (signal) {
            signal.addEventListener('abort', function () { window.clearInterval(timer); });
          }
        }
      })(sliders[i]);
    }
  }

  /**
   * Initialize draggable Before / After textile comparison sliders.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initBeforeAfter(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var widgets = root.querySelectorAll('[data-spand-compare]');
    for (var i = 0; i < widgets.length; i += 1) {
      (function (widget) {
        var range = widget.querySelector('[data-spand-compare-range]');
        if (!range) return;

        var sync = function () {
          var val = Math.max(8, Math.min(92, parseFloat(range.value) || 50));
          widget.style.setProperty('--spand-compare-pos', val + '%');
        };

        range.addEventListener('input', sync, listenerOpts);
        range.addEventListener('change', sync, listenerOpts);
        sync();
      })(widgets[i]);
    }
  }

  /**
   * Initialize interactive Press publication quote switcher.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initPressQuotes(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var sections = root.querySelectorAll('[data-spand-press]');
    for (var i = 0; i < sections.length; i += 1) {
      (function (sec) {
        var tabs = sec.querySelectorAll('[data-spand-press-tab]');
        var panels = sec.querySelectorAll('[data-spand-press-panel]');
        if (!tabs.length || !panels.length) return;

        for (var t = 0; t < tabs.length; t += 1) {
          tabs[t].addEventListener(
            'click',
            function (event) {
              var idx = event.currentTarget.getAttribute('data-spand-press-tab');
              for (var k = 0; k < tabs.length; k += 1) {
                var active = tabs[k].getAttribute('data-spand-press-tab') === idx;
                tabs[k].classList.toggle('is-active', active);
                tabs[k].setAttribute('aria-selected', active ? 'true' : 'false');
              }
              for (var p = 0; p < panels.length; p += 1) {
                var show = panels[p].getAttribute('data-spand-press-panel') === idx;
                panels[p].hidden = !show;
                panels[p].classList.toggle('is-active', show);
              }
            },
            listenerOpts
          );
        }
      })(sections[i]);
    }
  }

  /**
   * Populate live business-day estimated delivery window on product pages.
   * @param {Document|Element} root
   */
  function initDeliveryEstimate(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var addBusinessDays = function (startDate, days) {
      var date = new Date(startDate.getTime());
      var added = 0;
      while (added < days) {
        date.setDate(date.getDate() + 1);
        var day = date.getDay();
        if (day !== 0 && day !== 6) {
          added += 1;
        }
      }
      return date;
    };

    var els = root.querySelectorAll('[data-spand-delivery-window]');
    var fmt = { weekday: 'short', month: 'short', day: 'numeric' };
    for (var i = 0; i < els.length; i += 1) {
      var target = els[i].querySelector('[data-spand-delivery-dates]');
      if (!target) continue;
      var minDays = parseInt(els[i].getAttribute('data-min-days') || '3', 10);
      var maxDays = parseInt(els[i].getAttribute('data-max-days') || '5', 10);
      var now = new Date();
      var fromDate = addBusinessDays(now, minDays);
      var toDate = addBusinessDays(now, maxDays);
      try {
        target.textContent = fromDate.toLocaleDateString(undefined, fmt) + ' – ' + toDate.toLocaleDateString(undefined, fmt);
      } catch (_err) {
        target.textContent = minDays + '–' + maxDays + ' business days';
      }
    }
  }

  /**
   * Bind interactive Shop by Color swatch filters and automatic card swatch switching.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initShopByColor(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var sections = root.querySelectorAll('[data-spand-shop-by-color]');

    for (var i = 0; i < sections.length; i += 1) {
      (function (sec) {
        var filterBtns = sec.querySelectorAll('[data-spand-color-filter]');
        var items = sec.querySelectorAll('.spand-shop-color__item');
        var statusEl = sec.querySelector('[data-spand-color-status]');
        var resetBtn = sec.querySelector('.spand-shop-color__reset');
        if (!filterBtns.length || !items.length) return;

        for (var b = 0; b < filterBtns.length; b += 1) {
          filterBtns[b].addEventListener(
            'click',
            function (event) {
              var btn = event.currentTarget;
              var keyword = (btn.getAttribute('data-spand-color-filter') || 'all').toLowerCase();
              var label = btn.getAttribute('data-color-label') || 'All Shades';

              for (var k = 0; k < filterBtns.length; k += 1) {
                var isSame =
                  filterBtns[k].getAttribute('data-spand-color-filter') === keyword &&
                  filterBtns[k].classList.contains('spand-color-chip');
                if (filterBtns[k].classList.contains('spand-color-chip')) {
                  filterBtns[k].classList.toggle('is-active', isSame);
                  filterBtns[k].setAttribute('aria-selected', isSame ? 'true' : 'false');
                }
              }

              var visibleCount = 0;
              for (var it = 0; it < items.length; it += 1) {
                var tokens = (items[it].getAttribute('data-spand-color-tokens') || '').toLowerCase();
                var matches = keyword === 'all' || tokens.indexOf(keyword) !== -1;
                items[it].hidden = !matches;
                if (matches) {
                  visibleCount += 1;
                  if (keyword !== 'all') {
                    var cardSwatches = items[it].querySelectorAll('[data-spand-card-swatch]');
                    for (var cs = 0; cs < cardSwatches.length; cs += 1) {
                      var sVal = (cardSwatches[cs].getAttribute('data-swatch-value') || '').toLowerCase();
                      if (sVal.indexOf(keyword) !== -1) {
                        cardSwatches[cs].click();
                        break;
                      }
                    }
                  }
                }
              }

              if (statusEl) {
                if (keyword === 'all') {
                  statusEl.textContent = 'All Shades · ' + visibleCount + ' pieces';
                } else {
                  statusEl.textContent = label + ' · ' + visibleCount + ' pieces';
                }
              }

              if (resetBtn) {
                resetBtn.hidden = keyword === 'all';
              }
            },
            listenerOpts
          );
        }
      })(sections[i]);
    }
  }

  /**
   * Format price from Shopify Predictive Search payload cleanly.
   * @param {string|number} rawPrice
   * @param {string} moneyFormat
   * @returns {string}
   */
  function formatPredictivePrice(rawPrice, moneyFormat) {
    if (rawPrice === null || rawPrice === undefined || rawPrice === '') return '';
    var str = String(rawPrice).trim();
    if (/^\d+(\.\d+)?$/.test(str)) {
      return formatMoney(Math.round(parseFloat(str) * 100), moneyFormat);
    }
    return str;
  }

  /**
   * Build responsive Shopify CDN URL with explicit width when possible.
   * @param {string} url
   * @param {number} width
   * @returns {string}
   */
  function sizedImageUrl(url, width) {
    if (!url) return '';
    if (url.indexOf('width=') !== -1) return url;
    return url + (url.indexOf('?') === -1 ? '?' : '&') + 'width=' + String(width);
  }

  /**
   * Bind slide-down Search Popup modal and Shopify Predictive Search Autocomplete.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initPredictiveSearch(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var modal = root.querySelector('[data-spand-search-modal]') || document.querySelector('[data-spand-search-modal]');

    var openModal = function (modalEl) {
      if (!modalEl || typeof modalEl.showModal !== 'function') return;
      var openDrawers = document.querySelectorAll('dialog[open]');
      for (var d = 0; d < openDrawers.length; d += 1) {
        if (openDrawers[d] !== modalEl) {
          openDrawers[d].close();
        }
      }
      if (!modalEl.open) {
        modalEl.showModal();
      }
      var input = modalEl.querySelector('[data-spand-predictive-input]');
      if (input) {
        setTimeout(function () {
          input.focus();
        }, 40);
      }
    };

    var triggers = root.querySelectorAll('[data-spand-search-open]');
    for (var i = 0; i < triggers.length; i += 1) {
      triggers[i].addEventListener(
        'click',
        function (event) {
          var targetId = event.currentTarget.getAttribute('data-spand-search-open');
          var targetModal = targetId ? document.getElementById(targetId) : modal;
          openModal(targetModal);
        },
        listenerOpts
      );
    }

    if (root === document && modal) {
      document.addEventListener(
        'keydown',
        function (event) {
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            openModal(modal);
          }
        },
        listenerOpts
      );
    }

    var searchModals = root.querySelectorAll('[data-spand-search-modal]');
    for (var m = 0; m < searchModals.length; m += 1) {
      (function (modalEl) {
        var predictiveUrl = modalEl.getAttribute('data-predictive-url') || '/search/suggest.json';
        var searchUrl = modalEl.getAttribute('data-search-url') || '/search';
        var moneyFormat = modalEl.getAttribute('data-money-format') || '${{amount}}';
        var viewAllLabel = modalEl.getAttribute('data-view-all-label') || 'View all results';
        var noResultsText = modalEl.getAttribute('data-no-results-text') || 'No matches found.';

        var input = modalEl.querySelector('[data-spand-predictive-input]');
        var clearBtn = modalEl.querySelector('[data-spand-search-clear]');
        var closeBtn = modalEl.querySelector('[data-spand-search-close]');
        var defaultBox = modalEl.querySelector('[data-spand-search-default]');
        var resultsBox = modalEl.querySelector('[data-spand-search-results]');
        var statusEl = modalEl.querySelector('[data-spand-search-status]');
        var gridEl = modalEl.querySelector('[data-spand-results-grid]');
        var emptyEl = modalEl.querySelector('[data-spand-search-empty]');
        var queriesWrap = modalEl.querySelector('[data-spand-res-queries-wrap]');
        var queriesEl = modalEl.querySelector('[data-spand-res-queries]');
        var colsWrap = modalEl.querySelector('[data-spand-res-collections-wrap]');
        var colsEl = modalEl.querySelector('[data-spand-res-collections]');
        var pagesWrap = modalEl.querySelector('[data-spand-res-pages-wrap]');
        var pagesEl = modalEl.querySelector('[data-spand-res-pages]');
        var productsEl = modalEl.querySelector('[data-spand-res-products]');
        var viewAllEl = modalEl.querySelector('[data-spand-res-viewall]');

        if (closeBtn) {
          closeBtn.addEventListener(
            'click',
            function () {
              modalEl.close();
            },
            listenerOpts
          );
        }

        modalEl.addEventListener(
          'click',
          function (event) {
            if (event.target === modalEl) {
              modalEl.close();
            }
          },
          listenerOpts
        );

        var debounceId = null;
        var fetchController = null;

        var resetToDefault = function () {
          if (fetchController) fetchController.abort();
          if (clearBtn) clearBtn.hidden = true;
          if (defaultBox) defaultBox.hidden = false;
          if (resultsBox) resultsBox.hidden = true;
          if (statusEl) statusEl.hidden = true;
          if (emptyEl) emptyEl.hidden = true;
          if (gridEl) gridEl.hidden = true;
        };

        var renderModalResults = function (query, payload) {
          var res = (payload && payload.resources && payload.resources.results) || {};
          var queries = res.queries || [];
          var collections = res.collections || [];
          var articles = res.articles || [];
          var pages = res.pages || [];
          var editorialItems = articles.concat(pages);
          var products = res.products || [];

          if (statusEl) statusEl.hidden = true;

          if (!queries.length && !collections.length && !editorialItems.length && !products.length) {
            if (gridEl) gridEl.hidden = true;
            if (emptyEl) {
              emptyEl.textContent = noResultsText + ' ("' + query + '")';
              emptyEl.hidden = false;
            }
            return;
          }

          if (emptyEl) emptyEl.hidden = true;
          if (gridEl) gridEl.hidden = false;

          if (queriesEl && queriesWrap) {
            queriesEl.textContent = '';
            queriesWrap.hidden = !queries.length;
            for (var q = 0; q < queries.length; q += 1) {
              (function (qText) {
                var pillBtn = document.createElement('button');
                pillBtn.type = 'button';
                pillBtn.className = 'spand-search-modal__pill';
                pillBtn.textContent = qText;
                pillBtn.addEventListener('click', function () {
                  if (input) {
                    input.value = qText;
                    runSearch(qText);
                  }
                });
                queriesEl.appendChild(pillBtn);
              })(queries[q].text || '');
            }
          }

          if (colsEl && colsWrap) {
            colsEl.textContent = '';
            colsWrap.hidden = !collections.length;
            for (var c = 0; c < collections.length; c += 1) {
              var liC = document.createElement('li');
              var aC = document.createElement('a');
              aC.href = collections[c].url || '#';
              aC.className = 'spand-search-modal__link';
              aC.textContent = collections[c].title || '';
              liC.appendChild(aC);
              colsEl.appendChild(liC);
            }
          }

          if (pagesEl && pagesWrap) {
            pagesEl.textContent = '';
            pagesWrap.hidden = !editorialItems.length;
            for (var e = 0; e < editorialItems.length; e += 1) {
              var liP = document.createElement('li');
              var aP = document.createElement('a');
              aP.href = editorialItems[e].url || '#';
              aP.className = 'spand-search-modal__link';
              aP.textContent = editorialItems[e].title || '';
              liP.appendChild(aP);
              pagesEl.appendChild(liP);
            }
          }

          if (productsEl) {
            productsEl.textContent = '';
            for (var p = 0; p < products.length; p += 1) {
              var prod = products[p];
              var cardA = document.createElement('a');
              cardA.href = prod.url || '#';
              cardA.className = 'spand-search-card';

              var mediaDiv = document.createElement('div');
              mediaDiv.className = 'spand-search-card__media';
              var imgUrl = (prod.featured_image && prod.featured_image.url) || prod.image || '';
              if (imgUrl) {
                var img = document.createElement('img');
                img.src = sizedImageUrl(imgUrl, 480);
                img.alt = prod.title || '';
                img.loading = 'lazy';
                img.width = 480;
                img.height = 600;
                mediaDiv.appendChild(img);
              }
              cardA.appendChild(mediaDiv);

              if (prod.vendor) {
                var vendorSpan = document.createElement('span');
                vendorSpan.className = 'spand-search-card__vendor';
                vendorSpan.textContent = prod.vendor;
                cardA.appendChild(vendorSpan);
              }

              var titleSpan = document.createElement('span');
              titleSpan.className = 'spand-search-card__title';
              titleSpan.textContent = prod.title || '';
              cardA.appendChild(titleSpan);

              var priceSpan = document.createElement('span');
              priceSpan.className = 'spand-search-card__price';
              priceSpan.textContent = formatPredictivePrice(prod.price, moneyFormat);
              cardA.appendChild(priceSpan);

              productsEl.appendChild(cardA);
            }
          }

          if (viewAllEl) {
            viewAllEl.href = searchUrl + '?q=' + encodeURIComponent(query);
            viewAllEl.textContent = viewAllLabel + ' ("' + query + '") →';
          }
        };

        var runSearch = function (rawQuery) {
          var query = (rawQuery || '').trim();
          if (!query) {
            resetToDefault();
            return;
          }

          if (clearBtn) clearBtn.hidden = false;
          if (defaultBox) defaultBox.hidden = true;
          if (resultsBox) resultsBox.hidden = false;
          if (statusEl) statusEl.hidden = false;
          if (emptyEl) emptyEl.hidden = true;

          if (debounceId) clearTimeout(debounceId);
          debounceId = setTimeout(function () {
            if (fetchController) fetchController.abort();
            fetchController = typeof AbortController === 'function' ? new AbortController() : null;
            var url =
              predictiveUrl +
              '?q=' +
              encodeURIComponent(query) +
              '&resources[type]=product,collection,query,article,page&resources[limit]=6&resources[options][unavailable_products]=last';

            fetch(url, fetchController ? { signal: fetchController.signal } : undefined)
              .then(function (r) {
                if (!r.ok) throw new Error('Predictive search error');
                return r.json();
              })
              .then(function (data) {
                renderModalResults(query, data);
              })
              .catch(function (err) {
                if (err && err.name === 'AbortError') return;
                if (statusEl) statusEl.hidden = true;
              });
          }, 180);
        };

        if (input) {
          input.addEventListener(
            'input',
            function () {
              runSearch(input.value);
            },
            listenerOpts
          );
        }

        if (clearBtn) {
          clearBtn.addEventListener(
            'click',
            function () {
              if (input) {
                input.value = '';
                input.focus();
              }
              resetToDefault();
            },
            listenerOpts
          );
        }

        var popularBtns = modalEl.querySelectorAll('[data-spand-search-term]');
        for (var pb = 0; pb < popularBtns.length; pb += 1) {
          popularBtns[pb].addEventListener(
            'click',
            function (event) {
              var term = event.currentTarget.getAttribute('data-spand-search-term') || '';
              if (input) {
                input.value = term;
                input.focus();
              }
              runSearch(term);
            },
            listenerOpts
          );
        }
      })(searchModals[m]);
    }

    var pageForms = root.querySelectorAll('[data-spand-page-search]');
    for (var pf = 0; pf < pageForms.length; pf += 1) {
      (function (formEl) {
        var pageInput = formEl.querySelector('[data-spand-predictive-input]');
        var suggestBox = formEl.querySelector('[data-spand-page-suggest]');
        if (!pageInput || !suggestBox) return;

        var predUrl = formEl.getAttribute('data-predictive-url') || '/search/suggest.json';
        var moneyFmt = formEl.getAttribute('data-money-format') || '${{amount}}';
        var timer = null;
        var pageAbort = null;

        pageInput.addEventListener(
          'input',
          function () {
            var q = (pageInput.value || '').trim();
            if (!q) {
              if (pageAbort) pageAbort.abort();
              suggestBox.hidden = true;
              suggestBox.textContent = '';
              return;
            }
            if (timer) clearTimeout(timer);
            timer = setTimeout(function () {
              if (pageAbort) pageAbort.abort();
              pageAbort = typeof AbortController === 'function' ? new AbortController() : null;
              var reqUrl =
                predUrl +
                '?q=' +
                encodeURIComponent(q) +
                '&resources[type]=product,query&resources[limit]=6';
              fetch(reqUrl, pageAbort ? { signal: pageAbort.signal } : undefined)
                .then(function (res) {
                  return res.ok ? res.json() : null;
                })
                .then(function (payload) {
                  var res = (payload && payload.resources && payload.resources.results) || {};
                  var prods = res.products || [];
                  suggestBox.textContent = '';
                  if (!prods.length) {
                    suggestBox.hidden = true;
                    return;
                  }
                  var grid = document.createElement('div');
                  grid.className = 'spand-search-page-suggest__list';
                  for (var idx = 0; idx < prods.length; idx += 1) {
                    var item = prods[idx];
                    var link = document.createElement('a');
                    link.href = item.url || '#';
                    link.className = 'spand-search-page-suggest__item';
                    var imgSrc = (item.featured_image && item.featured_image.url) || item.image || '';
                    if (imgSrc) {
                      var thumb = document.createElement('img');
                      thumb.src = sizedImageUrl(imgSrc, 160);
                      thumb.alt = item.title || '';
                      thumb.className = 'spand-search-page-suggest__img';
                      link.appendChild(thumb);
                    }
                    var txtWrap = document.createElement('div');
                    var tSpan = document.createElement('div');
                    tSpan.textContent = item.title || '';
                    var pSpan = document.createElement('div');
                    pSpan.className = 'spand-search-card__price';
                    pSpan.textContent = formatPredictivePrice(item.price, moneyFmt);
                    txtWrap.appendChild(tSpan);
                    txtWrap.appendChild(pSpan);
                    link.appendChild(txtWrap);
                    grid.appendChild(link);
                  }
                  suggestBox.appendChild(grid);
                  suggestBox.hidden = false;
                })
                .catch(function () {});
            }, 180);
          },
          listenerOpts
        );
      })(pageForms[pf]);
    }
  }

  /**
   * Clean up observers, GSAP contexts, and event listeners for a section root.
   * @param {Document|Element} root
   */
  function destroySection(root) {
    if (!root) return;

    var existingObserver = sectionObservers.get(root);
    if (existingObserver) {
      existingObserver.disconnect();
      sectionObservers.delete(root);
    }

    var controller = sectionControllers.get(root);
    if (controller) {
      controller.abort();
      sectionControllers.delete(root);
    }

    var gsapCtx = sectionGsapContexts.get(root);
    if (gsapCtx && typeof gsapCtx.revert === 'function') {
      gsapCtx.revert();
      sectionGsapContexts.delete(root);
    }
  }

  /**
   * Boot SPAND theme scripts once DOM is ready and bind Shopify editor hooks.
   */
  function boot() {
    initSection(document);

    document.addEventListener('shopify:section:load', function (event) {
      initSection(event.target);
    });

    document.addEventListener('shopify:section:unload', function (event) {
      destroySection(event.target);
    });

    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', function (event) {
        if (event.matches) {
          revealAll(document);
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
