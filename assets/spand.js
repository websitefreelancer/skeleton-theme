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
   * Initialize all SPAND modules within a section or document root.
   * @param {Document|Element} root
   */
  function initSection(root) {
    if (!root) return;

    destroySection(root);

    if (typeof AbortController === 'function') {
      sectionControllers.set(root, new AbortController());
    }

    initRevealObserver(root);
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
