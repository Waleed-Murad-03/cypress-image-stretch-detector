/// <reference types="cypress" />

export type StretchResult = {
  isStretched: boolean;
  difference: number; // relative AR diff, e.g., 0.031 = 3.1%
  naturalAspectRatio: number;
  displayedAspectRatio: number;
  naturalWidth: number;
  naturalHeight: number;
  displayedWidth: number;
  displayedHeight: number;
  objectFit: string | null;
};

export type StretchOptions = {
  // leave defaults; you won't pass options from your spec
  respectObjectFit?: boolean; // default true
  assertNotStretched?: boolean; // default true
};

const aspect = (w: number, h: number) => w / (h || 1);
const isImg = (el: any): el is HTMLImageElement =>
  !!el && !!el.tagName && String(el.tagName).toUpperCase() === 'IMG';

function computeStretch(
  img: HTMLImageElement,
  respectObjectFit: boolean
): StretchResult {
  const naturalWidth = img.naturalWidth || 0;
  const naturalHeight = img.naturalHeight || 0;
  if (naturalWidth === 0 || naturalHeight === 0) {
    throw new Error(
      'checkImageNotStretched: image not loaded (natural size is 0).'
    );
  }

  const rect = img.getBoundingClientRect();
  const displayedWidth = Math.round(rect.width);
  const displayedHeight = Math.round(rect.height);

  const naturalAR = aspect(naturalWidth, naturalHeight);
  const displayedAR = aspect(displayedWidth, displayedHeight);
  const difference = Math.abs(displayedAR - naturalAR) / naturalAR;

  // use the element's own window (Cypress runs AUT in an iframe)
  const win = img.ownerDocument?.defaultView || window;
  const style = win.getComputedStyle(img);
  const objectFit = (style && (style as any).objectFit) || null;

  // threshold is HARD-CODED to 0
  const isStretched =
    respectObjectFit && objectFit && objectFit !== 'fill'
      ? false
      : difference > 0;

  return {
    isStretched,
    difference,
    naturalAspectRatio: naturalAR,
    displayedAspectRatio: displayedAR,
    naturalWidth,
    naturalHeight,
    displayedWidth,
    displayedHeight,
    objectFit,
  };
}

function waitForImageLoad(img: HTMLImageElement): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!img) return reject(new Error('No image element provided.'));
    if (img.complete && img.naturalWidth > 0) return resolve();
    const onLoad = () => resolve();
    const onError = () => reject(new Error('Image failed to load.'));
    img.addEventListener('load', onLoad, { once: true });
    img.addEventListener('error', onError, { once: true });
  });
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /**
       * Asserts the yielded element (must be exactly one <img>) is NOT stretched.
       * Threshold is fixed at 0.
       */
      checkImageNotStretched(
        options?: StretchOptions
      ): Chainable<JQuery<HTMLImageElement>>;
    }
  }
}

export function registerImageStretchCommand(): void {
  // @ts-ignore Cypress is provided at runtime
  const CypressGlobal: any = (globalThis as any).Cypress;
  if (!CypressGlobal) return;

  CypressGlobal.Commands.add(
    'checkImageNotStretched',
    { prevSubject: 'element' },
    (subject: JQuery<HTMLElement>, options?: StretchOptions) => {
      if (subject.length !== 1)
        throw new Error(
          `checkImageNotStretched: expected exactly 1 element, got ${subject.length}.`
        );

      const respectObjectFit = options?.respectObjectFit ?? true;
      const assertNotStretched = options?.assertNotStretched ?? true;

      // auto-scroll & ensure visible (helps lazy-loaded images)
      return cy
        .wrap(subject, { log: false })
        .scrollIntoView()
        .should('be.visible')
        .then(($el) => {
          const el = $el[0];
          if (!isImg(el))
            throw new Error('checkImageNotStretched: subject is not an <img>.');
          const img = el as HTMLImageElement;
          return waitForImageLoad(img).then(() => {
            const result = computeStretch(img, respectObjectFit);

            Cypress.log({
              name: 'imageStretch',
              message: `Δ ${(result.difference * 100).toFixed(
                2
              )}% (threshold 0%)`,
              consoleProps: () => result,
            });

            if (assertNotStretched) {
              expect(
                result.isStretched,
                `Expected image not to be stretched (Δ ${(
                  result.difference * 100
                ).toFixed(2)}%, threshold 0%, object-fit ${
                  result.objectFit ?? 'n/a'
                }).`
              ).to.eq(false);
            }
            return cy.wrap($el, { log: false });
          });
        });
    }
  );
}

// auto-register when required from Cypress support
(function autoRegisterIfCypressPresent() {
  // @ts-ignore
  if (typeof Cypress !== 'undefined') registerImageStretchCommand();
})();

export {};
