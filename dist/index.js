"use strict";
/// <reference types="cypress" />
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerImageStretchCommand = registerImageStretchCommand;
const aspect = (w, h) => w / (h || 1);
const isImg = (el) => !!el && !!el.tagName && String(el.tagName).toUpperCase() === 'IMG';
function computeStretch(img, respectObjectFit) {
    var _a;
    const naturalWidth = img.naturalWidth || 0;
    const naturalHeight = img.naturalHeight || 0;
    if (naturalWidth === 0 || naturalHeight === 0) {
        throw new Error('checkImageNotStretched: image not loaded (natural size is 0).');
    }
    const rect = img.getBoundingClientRect();
    const displayedWidth = Math.round(rect.width);
    const displayedHeight = Math.round(rect.height);
    const naturalAR = aspect(naturalWidth, naturalHeight);
    const displayedAR = aspect(displayedWidth, displayedHeight);
    const difference = Math.abs(displayedAR - naturalAR) / naturalAR;
    // use the element's own window (Cypress runs AUT in an iframe)
    const win = ((_a = img.ownerDocument) === null || _a === void 0 ? void 0 : _a.defaultView) || window;
    const style = win.getComputedStyle(img);
    const objectFit = (style && style.objectFit) || null;
    // threshold is HARD-CODED to 0
    const isStretched = respectObjectFit && objectFit && objectFit !== 'fill'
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
function waitForImageLoad(img) {
    return new Promise((resolve, reject) => {
        if (!img)
            return reject(new Error('No image element provided.'));
        if (img.complete && img.naturalWidth > 0)
            return resolve();
        const onLoad = () => resolve();
        const onError = () => reject(new Error('Image failed to load.'));
        img.addEventListener('load', onLoad, { once: true });
        img.addEventListener('error', onError, { once: true });
    });
}
function registerImageStretchCommand() {
    // @ts-ignore Cypress is provided at runtime
    const CypressGlobal = globalThis.Cypress;
    if (!CypressGlobal)
        return;
    CypressGlobal.Commands.add('checkImageNotStretched', { prevSubject: 'element' }, (subject, options) => {
        var _a, _b;
        if (subject.length !== 1)
            throw new Error(`checkImageNotStretched: expected exactly 1 element, got ${subject.length}.`);
        const respectObjectFit = (_a = options === null || options === void 0 ? void 0 : options.respectObjectFit) !== null && _a !== void 0 ? _a : true;
        const assertNotStretched = (_b = options === null || options === void 0 ? void 0 : options.assertNotStretched) !== null && _b !== void 0 ? _b : true;
        // auto-scroll & ensure visible (helps lazy-loaded images)
        return cy
            .wrap(subject, { log: false })
            .scrollIntoView()
            .should('be.visible')
            .then(($el) => {
            const el = $el[0];
            if (!isImg(el))
                throw new Error('checkImageNotStretched: subject is not an <img>.');
            const img = el;
            return waitForImageLoad(img).then(() => {
                var _a;
                const result = computeStretch(img, respectObjectFit);
                Cypress.log({
                    name: 'imageStretch',
                    message: `Δ ${(result.difference * 100).toFixed(2)}% (threshold 0%)`,
                    consoleProps: () => result,
                });
                if (assertNotStretched) {
                    expect(result.isStretched, `Expected image not to be stretched (Δ ${(result.difference * 100).toFixed(2)}%, threshold 0%, object-fit ${(_a = result.objectFit) !== null && _a !== void 0 ? _a : 'n/a'}).`).to.eq(false);
                }
                return cy.wrap($el, { log: false });
            });
        });
    });
}
// auto-register when required from Cypress support
(function autoRegisterIfCypressPresent() {
    // @ts-ignore
    if (typeof Cypress !== 'undefined')
        registerImageStretchCommand();
})();
