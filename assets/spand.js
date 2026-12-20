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

    var drawerTriggers = root.querySelectorAll('[data-spand-drawer-open]');
    for (var t = 0; t < drawerTriggers.length; t += 1) {
      drawerTriggers[t].addEventListener(
        'click',
        function (event) {
          var drawerId = event.currentTarget.getAttribute('data-spand-drawer-open');
          var drawer = drawerId ? document.getElementById(drawerId) : null;
          if (drawer && typeof drawer.showModal === 'function') {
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
              drawer.close();
            },
            listenerOpts
          );
        }

        drawer.addEventListener(
          'click',
          function (event) {
            if (event.target === drawer) {
              drawer.close();
            }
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

    var zoomTriggers = root.querySelectorAll('[data-spand-zoom-trigger]');
    for (var z = 0; z < zoomTriggers.length; z += 1) {
      zoomTriggers[z].addEventListener(
        'click',
        function (event) {
          var btn = event.currentTarget;
          var zoomModalId = btn.getAttribute('data-spand-zoom-trigger');
          var zoomSrc = btn.getAttribute('data-zoom-src');
          var zoomAlt = btn.getAttribute('data-zoom-alt') || '';
          var zoomModal = zoomModalId ? document.getElementById(zoomModalId) : null;
          if (!zoomModal || typeof zoomModal.showModal !== 'function') return;
          var zoomStage = zoomModal.querySelector('[data-spand-zoom-stage]');
          if (zoomStage && zoomSrc) {
            var zoomImg = zoomStage.querySelector('.spand-zoom-modal__img');
            if (!zoomImg) {
              zoomImg = document.createElement('img');
              zoomImg.className = 'spand-zoom-modal__img';
              zoomImg.width = 1600;
              zoomImg.height = 2000;
              zoomStage.appendChild(zoomImg);
            }
            zoomImg.src = zoomSrc;
            zoomImg.alt = zoomAlt;
          }
          zoomModal.showModal();
        },
        listenerOpts
      );
    }

    var zoomModals = root.querySelectorAll('.spand-zoom-modal');
    for (var zm = 0; zm < zoomModals.length; zm += 1) {
      (function (zModal) {
        var zClose = zModal.querySelector('[data-spand-modal-close]');
        if (zClose) {
          zClose.addEventListener(
            'click',
            function () {
              zModal.close();
            },
            listenerOpts
          );
        }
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
        var secondaryImg = card.querySelector('.spand-product-card__secondary-img');
        var cardLinks = card.querySelectorAll('[data-spand-card-link], .spand-product-card__media > a.spand-image');
        var colorLabelEl = card.querySelector('[data-spand-card-color-label]');
        var quickAddForm = card.querySelector('.spand-product-card__quick-add-form');
        var variantInput = card.querySelector('[data-spand-card-variant-input]');
        var variantsEl = card.querySelector('[data-spand-card-variants]');
        var cardVariants = [];
        var colorPos = variantsEl ? variantsEl.getAttribute('data-color-option-pos') : '';
        var sizePos = variantsEl ? variantsEl.getAttribute('data-size-option-pos') : '';
        if (variantsEl) {
          try {
            cardVariants = JSON.parse(variantsEl.textContent || '[]');
          } catch (e) {
            cardVariants = [];
          }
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

                if (primaryImg && newSrc) {
                  primaryImg.removeAttribute('srcset');
                  primaryImg.src = newSrc;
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
                quickAddForm.submit();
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
    var value = (Number(cents || 0) / 100).toFixed(2);
    var template = format || '${{amount}}';
    return template
      .replace(/\{\{\s*amount_no_decimals\s*\}\}/g, Math.round(Number(cents || 0) / 100).toString())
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
        var galleryLayout = sectionEl.getAttribute('data-gallery-layout') || 'grid';
        var slides = sectionEl.querySelectorAll('[data-spand-media-id]');
        var thumbs = sectionEl.querySelectorAll('[data-spand-thumb-target]');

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
            if (galleryLayout === 'grid') {
              slides[a].hidden = !belongs;
            } else {
              slides[a].hidden = slides[a] !== matchedSlides[0];
            }
          }

          var firstMatchedThumb = null;
          for (var t = 0; t < thumbs.length; t += 1) {
            var thumbBelongs = thumbs[t].getAttribute('data-spand-media-color') === colorHandle;
            thumbs[t].hidden = !thumbBelongs;
            if (thumbBelongs && !firstMatchedThumb) {
              firstMatchedThumb = thumbs[t];
            }
            thumbs[t].setAttribute('aria-current', thumbs[t] === firstMatchedThumb ? 'true' : 'false');
          }
        };

        var initialColor = sectionEl.getAttribute('data-active-color');
        if (initialColor) {
          filterGalleryByColor(initialColor);
        }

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
        var stockEl = sectionEl.querySelector('[data-spand-stock-badge]');
        var atcBtn = sectionEl.querySelector('[data-spand-atc-btn]');
        var stickyVariantEl = sectionEl.querySelector('[data-spand-sticky-variant]');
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

          if (stickyBtn) {
            stickyBtn.disabled = !match.available;
            stickyBtn.textContent = match.available ? 'Add to cart' : 'Sold out';
          }

          if (match.featured_media && match.featured_media.id && galleryLayout === 'thumbnails') {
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

        var inputs = picker.querySelectorAll('[data-spand-option-input]');
        for (var p = 0; p < inputs.length; p += 1) {
          inputs[p].addEventListener('change', onOptionChange, listenerOpts);
        }
      })(sections[i]);
    }
  }

  /**
   * Initialize GSAP ScrollTrigger horizontal pinned lookbook sections.
   * @param {Document|Element} root
   */
  function initHorizontalLookbook(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    if (isReducedMotion() || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    if (window.innerWidth < 1024) return;

    window.gsap.registerPlugin(window.ScrollTrigger);
    var sections = root.querySelectorAll('[data-spand-horizontal-scroll]');
    if (!sections.length) return;

    for (var i = 0; i < sections.length; i += 1) {
      (function (sectionEl) {
        if (sectionEl.getAttribute('data-pin-desktop') === 'false') return;
        var pinEl = sectionEl.querySelector('[data-spand-horizontal-pin]');
        var track = sectionEl.querySelector('[data-spand-horizontal-track]');
        var viewport = sectionEl.querySelector('.spand-horizontal__viewport');
        var progressBar = sectionEl.querySelector('[data-spand-horizontal-progress]');
        var counter = sectionEl.querySelector('[data-spand-horizontal-counter]');
        if (!pinEl || !track || !viewport) return;

        var totalCards = track.querySelectorAll('.spand-horizontal__card').length;
        var ctx = window.gsap.context(function () {
          var getDistance = function () {
            return Math.max(0, track.scrollWidth - viewport.clientWidth + 64);
          };

          if (getDistance() <= 0) return;

          sectionEl.setAttribute('data-gsap-active', 'true');

          window.gsap.to(track, {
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
                if (progressBar) {
                  progressBar.style.transform = 'scaleX(' + Math.max(0.12, self.progress) + ')';
                }
                if (counter && totalCards > 0) {
                  var current = Math.min(totalCards, Math.max(1, Math.round(self.progress * (totalCards - 1)) + 1));
                  counter.textContent =
                    (current < 10 ? '0' + current : String(current)) +
                    ' / ' +
                    (totalCards < 10 ? '0' + totalCards : String(totalCards));
                }
              }
            }
          });
        }, sectionEl);

        sectionGsapContexts.set(sectionEl, ctx);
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
    initHeaderNavigation(root, signal);
    initQuickView(root, signal);
    initProductCards(root, signal);
    initProductGallery(root, signal);
    initProductSection(root, signal);
    initHorizontalLookbook(root);
    initTabbedCollections(root, signal);
    initShopTheLook(root, signal);
    initCollectionToolbar(root, signal);
    initShopByColor(root, signal);
    initPredictiveSearch(root, signal);
    initRecommendations(root);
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
