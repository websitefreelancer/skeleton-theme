/**
 * SPAND Theme — Primary JavaScript Entry Point
 * Vanilla JS, modular lifecycle, Shopify Theme Editor compatible.
 */
(function () {
  'use strict';

  var sectionObservers = new WeakMap();
  var sectionControllers = new WeakMap();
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

    var dialogs = root.querySelectorAll('.spand-quick-view-dialog');
    for (var j = 0; j < dialogs.length; j += 1) {
      (function (dialog) {
        var closeBtn = dialog.querySelector('[data-spand-quick-view-close]');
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
  }

  /**
   * Play/pause secondary hover videos on product cards.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initProductCardHoverVideo(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function' || isReducedMotion()) return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var cards = root.querySelectorAll('[data-spand-product-card]');

    for (var i = 0; i < cards.length; i += 1) {
      (function (card) {
        var video = card.querySelector('.spand-product-card__video');
        if (!video) return;

        var startVideo = function () {
          if (typeof video.play === 'function') {
            var playPromise = video.play();
            if (playPromise && typeof playPromise.catch === 'function') {
              playPromise.catch(function () {});
            }
          }
        };

        var stopVideo = function () {
          if (typeof video.pause === 'function') {
            video.pause();
          }
        };

        card.addEventListener('mouseenter', startVideo, listenerOpts);
        card.addEventListener('mouseleave', stopVideo, listenerOpts);
        card.addEventListener('focusin', startVideo, listenerOpts);
        card.addEventListener('focusout', stopVideo, listenerOpts);
      })(cards[i]);
    }
  }

  /**
   * Bind PDP thumbnail switches when present.
   * @param {Document|Element} root
   * @param {AbortSignal|undefined} signal
   */
  function initProductGallery(root, signal) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    var listenerOpts = signal ? { signal: signal } : undefined;
    var galleries = root.querySelectorAll('[data-spand-product-gallery]');

    for (var i = 0; i < galleries.length; i += 1) {
      (function (gallery) {
        var thumbs = gallery.querySelectorAll('[data-spand-thumb-target]');
        var slides = gallery.querySelectorAll('[data-spand-media-id]');
        if (!thumbs.length || !slides.length) return;

        for (var t = 0; t < thumbs.length; t += 1) {
          thumbs[t].addEventListener(
            'click',
            function (event) {
              var targetId = event.currentTarget.getAttribute('data-spand-thumb-target');
              if (!targetId) return;

              for (var s = 0; s < slides.length; s += 1) {
                var isMatch = slides[s].getAttribute('data-spand-media-id') === targetId;
                slides[s].hidden = !isMatch;
              }

              for (var b = 0; b < thumbs.length; b += 1) {
                var active = thumbs[b] === event.currentTarget;
                thumbs[b].setAttribute('aria-current', active ? 'true' : 'false');
              }
            },
            listenerOpts
          );
        }
      })(galleries[i]);
    }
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
    initRevealObserver(root);
    initQuickView(root, signal);
    initProductCardHoverVideo(root, signal);
    initProductGallery(root, signal);
  }

  /**
   * Clean up observers and event listeners associated with a section root.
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
